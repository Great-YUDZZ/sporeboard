package id.sporeboard.app.sync

import android.content.Context
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.TimeUnit

private const val MAX_ANDROID_SYNC_BYTES = 8L * 1024L * 1024L

/**
 * Worker latar belakang Android menggunakan WorkManager dengan constraint jaringan aktif.
 * Mengirim file update Yjs dari outbox/ ke POST /api/sync/:boardId/outbox (maks 8 MB)
 * dan menarik update terbaru dari GET /api/sync/:boardId/inbox ke inbox/.
 * Menggunakan WorkManager standar agar patuh terhadap batas foreground service Android 15+.
 */
class SporeSyncWorker(
    appContext: Context,
    workerParams: WorkerParameters,
) : CoroutineWorker(appContext, workerParams) {

    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        val store = SecureTokenStore(applicationContext)
        val serverUrl = store.getServerUrl()?.trimEnd('/') ?: return@withContext Result.success()
        val token = store.getMemberToken() ?: return@withContext Result.success()

        val syncRoot = File(applicationContext.filesDir, "sync")
        val outboxRoot = File(syncRoot, "outbox")
        val inboxRoot = File(syncRoot, "inbox")

        var needsRetry = false
        val touchedBoards = mutableSetOf<String>()

        // 1. Kirim seluruh file biner tertunda di outbox/<boardId>/*.yjs.
        if (outboxRoot.isDirectory) {
            outboxRoot.listFiles()?.filter { it.isDirectory }?.forEach { boardDir ->
                val boardId = boardDir.name
                touchedBoards.add(boardId)
                val files = boardDir.listFiles { f -> f.isFile && f.name.endsWith(".yjs") }
                    ?.sortedBy { it.name }
                    .orEmpty()

                for (file in files) {
                    if (file.length() <= 0L || file.length() > MAX_ANDROID_SYNC_BYTES) {
                        // File > 8 MB ditunda sampai koneksi WebSocket langsung saat aplikasi dibuka.
                        continue
                    }
                    val status = pushOutboxFile(serverUrl, token, boardId, file)
                    when (status) {
                        in 200..299 -> file.delete()
                        410 -> {
                            // Papan tombstoned: bersihkan outbox dan inbox papan tersebut.
                            file.delete()
                            File(inboxRoot, boardId).deleteRecursively()
                        }
                        401, 403 -> return@withContext Result.failure()
                        else -> needsRetry = true
                    }
                }
            }
        }

        // 2. Tarik update terbaru dari server untuk setiap papan aktif ke inbox/<boardId>/.
        for (boardId in touchedBoards) {
            val pulled = pullInboxDiff(serverUrl, token, boardId, File(inboxRoot, boardId))
            if (!pulled) {
                needsRetry = true
            }
        }

        if (needsRetry) Result.retry() else Result.success()
    }

    private fun pushOutboxFile(serverUrl: String, token: String, boardId: String, file: File): Int {
        val endpoint = URL("$serverUrl/api/sync/$boardId/outbox")
        val conn = (endpoint.openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            doOutput = true
            connectTimeout = 15_000
            readTimeout = 30_000
            setRequestProperty("Authorization", "Bearer $token")
            setRequestProperty("Content-Type", "application/octet-stream")
            setFixedLengthStreamingMode(file.length())
        }
        return try {
            file.inputStream().use { input ->
                conn.outputStream.use { output -> input.copyTo(output) }
            }
            conn.responseCode
        } catch (_: Exception) {
            503
        } finally {
            conn.disconnect()
        }
    }

    private fun pullInboxDiff(serverUrl: String, token: String, boardId: String, targetDir: File): Boolean {
        val endpoint = URL("$serverUrl/api/sync/$boardId/inbox")
        val conn = (endpoint.openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            connectTimeout = 15_000
            readTimeout = 30_000
            setRequestProperty("Authorization", "Bearer $token")
        }
        return try {
            val code = conn.responseCode
            if (code == 410) {
                targetDir.deleteRecursively()
                return true
            }
            if (code !in 200..299) {
                return false
            }
            val bytes = conn.inputStream.use { it.readBytes() }
            if (bytes.isNotEmpty() && bytes.size.toLong() <= MAX_ANDROID_SYNC_BYTES) {
                targetDir.mkdirs()
                val outFile = File(targetDir, "${System.currentTimeMillis()}.yjs")
                outFile.writeBytes(bytes)
            }
            true
        } catch (_: Exception) {
            false
        } finally {
            conn.disconnect()
        }
    }
}

object SporeSyncScheduler {
    private const val ONE_OFF_NAME = "sporeboard_outbox_immediate"
    private const val PERIODIC_NAME = "sporeboard_periodic_sync"

    private fun networkConstraints(): Constraints =
        Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build()

    fun enqueueImmediateSync(context: Context) {
        val req = OneTimeWorkRequestBuilder<SporeSyncWorker>()
            .setConstraints(networkConstraints())
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
            .build()
        WorkManager.getInstance(context).enqueueUniqueWork(
            ONE_OFF_NAME,
            ExistingWorkPolicy.REPLACE,
            req,
        )
    }

    fun schedulePeriodicSync(context: Context) {
        val req = PeriodicWorkRequestBuilder<SporeSyncWorker>(15, TimeUnit.MINUTES)
            .setConstraints(networkConstraints())
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 1, TimeUnit.MINUTES)
            .build()
        WorkManager.getInstance(context).enqueueUniquePeriodicWork(
            PERIODIC_NAME,
            ExistingPeriodicWorkPolicy.KEEP,
            req,
        )
    }
}
