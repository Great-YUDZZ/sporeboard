import { describe, expect, it } from "vitest";
import { parseInviteInput } from "../inviteParser.js";

describe("parseInviteInput", () => {
  it("mengekstrak serverUrl dan inviteCode dari tautan LAN lengkap", () => {
    const res = parseInviteInput("http://192.168.1.24:8080/?code=k7m9qp");
    expect(res).toEqual({
      serverUrl: "http://192.168.1.24:8080",
      inviteCode: "K7M9QP",
    });
  });

  it("mengekstrak serverUrl dan inviteCode dari tautan Cloudflare Quick Tunnel", () => {
    const res = parseInviteInput("https://spore-demo.trycloudflare.com/?code=AB12CD");
    expect(res).toEqual({
      serverUrl: "https://spore-demo.trycloudflare.com",
      inviteCode: "AB12CD",
    });
  });

  it("mengekstrak kode 6 karakter biasa tanpa mengubah serverUrl", () => {
    const res = parseInviteInput("k7m9qp");
    expect(res).toEqual({
      inviteCode: "K7M9QP",
    });
  });

  it("menolak skema berbahaya seperti javascript:", () => {
    const res = parseInviteInput("javascript:alert(1)");
    expect(res.error).toBeTruthy();
    expect(res.serverUrl).toBeUndefined();
  });
});
