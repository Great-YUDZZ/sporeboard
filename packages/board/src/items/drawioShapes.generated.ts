// BERKAS HASIL GENERATE. Jangan diedit manual.
// Dihasilkan oleh scripts/import-drawio-stencils.mjs dari stencil draw.io
// (https://app.diagrams.net/stencils, Apache-2.0, atribusi di docs/LICENSE_AUDIT.md).

export interface DrawioShapeData {
  id: string;
  label: string;
  category: string;
  width: number;
  height: number;
  background: string;
  foreground: string;
  // Titik koneksi bawaan stencil sebagai fraksi 0..1.
  connections?: Array<{ name: string; x: number; y: number }>;
  // Posisi tengah kotak teks stencil sebagai fraksi 0..1 (bila stencil mendefinisikannya).
  textX?: number;
  textY?: number;
}

export const DRAWIO_SHAPES: readonly DrawioShapeData[] = [
  {
    "id": "umum/4-point-star",
    "label": "4 Point Star",
    "category": "Umum",
    "width": 92,
    "height": 92,
    "background": "M 46 0 L 56 36 L 92 46 L 56 56 L 46 92 L 36 56 L 0 46 L 36 36 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "umum/6-point-star",
    "label": "6 Point Star",
    "category": "Umum",
    "width": 96,
    "height": 84.5,
    "background": "M 23 28.9 L 23 0 L 48 14.4 L 73 0 L 73 28.9 L 96 42.2 L 73 55.6 L 73 84.5 L 48 70 L 23 84.5 L 23 55.6 L 0 42.2 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N1",
        "x": 0.24,
        "y": 0
      },
      {
        "name": "S1",
        "x": 0.24,
        "y": 1
      },
      {
        "name": "N2",
        "x": 0.76,
        "y": 0
      },
      {
        "name": "S2",
        "x": 0.76,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "umum/8-point-star",
    "label": "8 Point Star",
    "category": "Umum",
    "width": 96,
    "height": 96,
    "background": "M 28 28 L 28 0 L 48 20 L 68 0 L 68 28 L 96 28 L 76 48 L 96 68 L 68 68 L 68 96 L 48 76 L 28 96 L 28 68 L 0 68 L 20 48 L 0 28 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N1",
        "x": 0.29,
        "y": 0
      },
      {
        "name": "S1",
        "x": 0.29,
        "y": 1
      },
      {
        "name": "N2",
        "x": 0.71,
        "y": 0
      },
      {
        "name": "S2",
        "x": 0.71,
        "y": 1
      },
      {
        "name": "W1",
        "x": 0,
        "y": 0.29
      },
      {
        "name": "W2",
        "x": 0,
        "y": 0.71
      },
      {
        "name": "E1",
        "x": 1,
        "y": 0.29
      },
      {
        "name": "E2",
        "x": 1,
        "y": 0.71
      }
    ]
  },
  {
    "id": "umum/banner",
    "label": "Banner",
    "category": "Umum",
    "width": 96,
    "height": 50,
    "background": "M 0 50 L 38 50 A 2.5 2.5 0 0 0 40.5 47.5 L 40.5 40 L 55.5 40 L 55.5 47.5 A 2.5 2.5 0 0 0 58 50 L 96 50 L 83 30 L 96 10 L 70.5 10 L 70.5 2.5 A 2.5 2.5 0 0 0 68 0 L 28 0 A 2.5 2.5 0 0 0 25.5 2.5 L 25.5 10 L 0 10 L 13 30 Z",
    "foreground": "M 40.5 47.5 A 2.5 2.5 0 0 0 38 45 L 28 45 A 2.5 2.5 0 1 1 28 40 L 68 40 A 2.5 2.5 0 0 1 68 45 L 58 45 A 2.5 2.5 0 0 0 55.5 47.5 M 25.5 42.5 L 25.5 10 M 70.5 42.5 L 70.5 10",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.8
      },
      {
        "name": "W",
        "x": 0.13,
        "y": 0.6
      },
      {
        "name": "E",
        "x": 0.87,
        "y": 0.6
      }
    ]
  },
  {
    "id": "umum/cloud-callout",
    "label": "Cloud Callout",
    "category": "Umum",
    "width": 90.41,
    "height": 61.4,
    "background": "M 12.1 31.8 A 8 8 0 1 1 12.1 16.8 A 12 12 0 0 1 33.1 8.8 A 14 14 0 0 1 59.1 8.8 A 12 12 0 0 1 79.1 16.8 A 8 8 0 1 1 79.1 31.8 A 12 12 0 0 1 58.1 38.8 A 14 14 0 0 1 34.1 38.8 A 10 8 0 0 1 12.1 31.8 Z",
    "foreground": "M 0 0 L 0 0 L 0 0 L 0 0 Z M 9.1 48.800000000000004 A 6 2.7 0 1 0 21.1 48.800000000000004 A 6 2.7 0 1 0 9.1 48.800000000000004 Z M 4.3 55.3 A 3.8 1.8 0 1 0 11.899999999999999 55.3 A 3.8 1.8 0 1 0 4.3 55.3 Z M 0 60.099999999999994 A 2.4 1.3 0 1 0 4.8 60.099999999999994 A 2.4 1.3 0 1 0 0 60.099999999999994 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.74
      },
      {
        "name": "W",
        "x": 0.015,
        "y": 0.4
      },
      {
        "name": "E",
        "x": 0.993,
        "y": 0.4
      },
      {
        "name": "SW",
        "x": 0.01,
        "y": 0.995
      }
    ]
  },
  {
    "id": "umum/cloud-rect",
    "label": "Cloud Rect",
    "category": "Umum",
    "width": 212.54,
    "height": 175.05,
    "background": "M 8.46 0 C 3.79 0 0 3.79 0 8.46 C 0 11.02 1.17 13.44 3.16 15.05 C 1.16 16.65 0 19.08 0 21.64 C 0 24.2 1.17 26.62 3.16 28.22 C 1.16 29.83 0 32.25 0 34.81 C 0 37.38 1.17 39.8 3.16 41.4 C 1.16 43.01 0 45.43 0 47.99 C 0 50.55 1.17 52.98 3.16 54.58 C 1.16 56.18 0 58.61 0 61.17 C 0 63.73 1.17 66.15 3.16 67.76 C 1.16 69.36 0 71.79 0 74.35 C 0 76.91 1.17 79.33 3.16 80.93 C 1.16 82.54 0 84.96 0 87.53 C 0 90.09 1.17 92.51 3.16 94.11 C 1.16 95.71 0 98.14 0 100.7 C 0 103.26 1.17 105.68 3.16 107.29 C 1.16 108.89 0 111.32 0 113.88 C 0 116.44 1.17 118.86 3.16 120.47 C 1.16 122.07 0 124.49 0 127.06 C 0 129.62 1.17 132.04 3.16 133.64 C 1.16 135.25 0 137.67 0 140.23 C 0 142.79 1.17 145.22 3.16 146.82 C 1.16 148.42 0 150.85 0 153.41 C 0 155.97 1.17 158.39 3.16 160 C 1.16 161.6 0 164.03 0 166.59 C 0 171.26 3.79 175.05 8.46 175.05 C 11.29 175.05 13.94 173.63 15.5 171.27 C 17.07 173.63 19.71 175.05 22.55 175.05 C 25.34 175.05 27.95 173.67 29.53 171.37 C 31.1 173.67 33.71 175.05 36.5 175.05 C 39.29 175.05 41.9 173.67 43.48 171.37 C 45.05 173.67 47.66 175.05 50.45 175.05 C 53.24 175.05 55.85 173.67 57.43 171.37 C 59 173.67 61.61 175.05 64.4 175.05 C 67.19 175.05 69.8 173.67 71.38 171.37 C 72.95 173.67 75.56 175.05 78.35 175.05 C 81.14 175.05 83.75 173.67 85.33 171.37 C 86.91 173.67 89.51 175.05 92.3 175.05 C 95.09 175.05 97.7 173.67 99.28 171.37 C 100.86 173.67 103.46 175.05 106.25 175.05 C 109.04 175.05 111.65 173.67 113.23 171.37 C 114.81 173.67 117.41 175.05 120.2 175.05 C 122.99 175.05 125.61 173.67 127.18 171.37 C 128.76 173.67 131.36 175.05 134.15 175.05 C 136.94 175.05 139.56 173.67 141.13 171.37 C 142.71 173.67 145.32 175.05 148.1 175.05 C 150.9 175.05 153.51 173.67 155.08 171.37 C 156.66 173.67 159.27 175.05 162.06 175.05 C 164.85 175.05 167.46 173.67 169.03 171.37 C 170.61 173.67 173.22 175.05 176 175.05 C 178.8 175.05 181.41 173.67 182.98 171.37 C 184.56 173.67 187.17 175.05 189.96 175.05 C 192.8 175.05 195.45 173.61 197.02 171.24 C 198.58 173.62 201.23 175.05 204.08 175.05 C 208.75 175.05 212.54 171.26 212.54 166.59 C 212.54 164.03 211.38 161.61 209.38 160 C 211.38 158.4 212.54 155.97 212.54 153.41 C 212.54 150.85 211.38 148.43 209.38 146.83 C 211.38 145.22 212.54 142.8 212.54 140.23 C 212.54 137.67 211.38 135.25 209.38 133.65 C 211.38 132.04 212.54 129.62 212.54 127.06 C 212.54 124.5 211.38 122.08 209.38 120.47 C 211.38 118.87 212.54 116.44 212.54 113.88 C 212.54 111.32 211.38 108.9 209.38 107.29 C 211.38 105.69 212.54 103.26 212.54 100.7 C 212.54 98.14 211.38 95.72 209.38 94.12 C 211.38 92.51 212.54 90.09 212.54 87.53 C 212.54 84.97 211.38 82.54 209.38 80.94 C 211.38 79.33 212.54 76.91 212.54 74.35 C 212.54 71.79 211.38 69.37 209.38 67.76 C 211.38 66.16 212.54 63.73 212.54 61.17 C 212.54 58.61 211.38 56.19 209.38 54.58 C 211.38 52.98 212.54 50.56 212.54 47.99 C 212.54 45.43 211.38 43.01 209.38 41.41 C 211.38 39.8 212.54 37.38 212.54 34.81 C 212.54 32.25 211.38 29.83 209.38 28.23 C 211.38 26.62 212.54 24.2 212.54 21.64 C 212.54 19.08 211.38 16.66 209.38 15.05 C 211.38 13.45 212.54 11.02 212.54 8.46 C 212.54 3.79 208.75 0 204.08 0 C 201.24 0 198.58 1.44 197.02 3.81 C 195.46 1.43 192.8 0 189.96 0 C 187.16 0 184.55 1.38 182.98 3.68 C 181.4 1.38 178.79 0 176 0 C 173.21 0 170.6 1.38 169.02 3.68 C 167.45 1.38 164.84 0 162.06 0 C 159.26 0 156.65 1.38 155.07 3.68 C 153.5 1.38 150.89 0 148.1 0 C 145.31 0 142.7 1.38 141.12 3.68 C 139.55 1.38 136.94 0 134.15 0 C 131.36 0 128.75 1.38 127.17 3.68 C 125.6 1.38 122.99 0 120.2 0 C 117.41 0 114.8 1.38 113.22 3.68 C 111.65 1.38 109.04 0 106.25 0 C 103.46 0 100.85 1.38 99.27 3.68 C 97.7 1.38 95.09 0 92.3 0 C 89.51 0 86.9 1.38 85.32 3.68 C 83.75 1.38 81.14 0 78.35 0 C 75.56 0 72.95 1.38 71.37 3.68 C 69.79 1.38 67.19 0 64.4 0 C 61.61 0 59 1.38 57.42 3.68 C 55.84 1.38 53.24 0 50.45 0 C 47.66 0 45.05 1.38 43.47 3.68 C 41.89 1.38 39.29 0 36.5 0 C 33.71 0 31.09 1.38 29.52 3.68 C 27.94 1.38 25.34 0 22.55 0 C 19.71 0 17.07 1.42 15.5 3.78 C 13.94 1.42 11.29 0 8.46 0 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NE",
        "x": 0.988,
        "y": 0.014
      },
      {
        "name": "SE",
        "x": 0.988,
        "y": 0.986
      },
      {
        "name": "SW",
        "x": 0.012,
        "y": 0.986
      },
      {
        "name": "NW",
        "x": 0.012,
        "y": 0.014
      }
    ]
  },
  {
    "id": "umum/cone",
    "label": "Cone",
    "category": "Umum",
    "width": 99,
    "height": 96.91,
    "background": "M 49.5 0 L 99 88 A 25 4.5 0 1 1 0 88 Z",
    "foreground": "M 0 88 A 25 4.5 0 1 1 99 88",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      }
    ]
  },
  {
    "id": "umum/cross",
    "label": "Cross",
    "category": "Umum",
    "width": 98,
    "height": 98,
    "background": "M 0 34 L 34 34 L 34 0 L 64 0 L 64 34 L 98 34 L 98 64 L 64 64 L 64 98 L 34 98 L 34 64 L 0 64 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "umum/document",
    "label": "Document",
    "category": "Umum",
    "width": 99,
    "height": 98,
    "background": "M 98 14 L 98 98 L 0 98 L 0 0 L 84 0 Z",
    "foreground": "M 84 0 A 18 10 0 0 1 79 9 L 98 14.3",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "umum/flash",
    "label": "Flash",
    "category": "Umum",
    "width": 60,
    "height": 95.5,
    "background": "M 0 95.5 L 20 75.5 L 3 61.5 L 20 49.5 L 3 31.5 L 34 0 L 60 25.5 L 36 39.5 L 50 53.5 L 29 65.5 L 42 76.5 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.565,
        "y": 0
      },
      {
        "name": "SW",
        "x": 0,
        "y": 0.995
      }
    ]
  },
  {
    "id": "umum/half-circle",
    "label": "Half Circle",
    "category": "Umum",
    "width": 98,
    "height": 49,
    "background": "M 0 0 A 44.5 44.5 0 1 0 98 0 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      }
    ]
  },
  {
    "id": "umum/heart",
    "label": "Heart",
    "category": "Umum",
    "width": 103.89,
    "height": 94.74,
    "background": "M 51.94 94.74 C 55.79 90.78 77.8 68.16 91.56 54.03 C 103.89 41.37 103.62 22.91 92.42 11.46 C 81.21 0 63.09 0.05 51.94 11.56 C 40.79 0.05 22.67 0 11.47 11.45 C 0.26 22.9 0 41.36 12.32 54.03 C 26.08 68.16 48.09 90.78 51.94 94.74 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.115
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0.07,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.93,
        "y": 0.5
      }
    ]
  },
  {
    "id": "umum/loud-callout",
    "label": "Loud Callout",
    "category": "Umum",
    "width": 93.3,
    "height": 59.9,
    "background": "M 14.9 43.9 L 9.3 46.7 L 11.1 40.9 L 6.6 43.9 L 8.3 39.2 L 2.8 40.8 L 6.6 36.4 L 0.9 36.2 L 5.8 32.7 L 0 30.8 L 5.3 28.2 L 0.3 25.6 L 5.9 24.19 L 0.8 19.9 L 6.5 19.8 L 2.8 15.1 L 8.2 16.1 L 5.9 11.3 L 11.5 13.2 L 10.2 8.7 L 15.7 10.6 L 14.9 6.15 L 19.2 9.3 L 19.8 4.3 L 23.4 8 L 23.8 3.4 L 28.5 6.9 L 30.3 1.3 L 33.3 6.2 L 34.7 0.6 L 38.2 6 L 40.6 0 L 42.8 5.8 L 45.6 0 L 47.1 6 L 51.3 1 L 50.8 6.3 L 55.4 0.6 L 55.1 6.6 L 60.5 1.4 L 61.1 7.1 L 66.1 2.7 L 66.2 8.7 L 71.9 4.4 L 70.5 10 L 77.6 6.2 L 74.9 11.8 L 83.9 7.8 L 80.1 13.6 L 88.1 11.9 L 85.2 17 L 91.2 16.9 L 87 20.1 L 93.3 21.2 L 87.9 24 L 93.2 25.8 L 86.8 26.8 L 92.4 30.3 L 86.6 30.8 L 90.9 34.8 L 84.2 33.5 L 87.8 38.8 L 82 36.6 L 84.7 41.7 L 79.2 40.7 L 79.8 46 L 76.3 42.9 L 75.6 48.6 L 72 44.7 L 71.7 51.2 L 68 46 L 66.2 52.1 L 63.7 46.6 L 61.2 53.7 L 59.7 47.6 L 56.9 53.8 L 55 48.1 L 52.8 53.9 L 50.9 48.1 L 48.4 54.5 L 47 48.1 L 44.4 53.7 L 43.2 47.4 L 40.1 54.2 L 38.8 47.4 L 36.3 54.7 L 35.6 47.8 L 32.4 55.1 L 30.9 46.6 L 28.6 53.3 L 26.8 47.8 L 3.8 59.9 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.49,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.52,
        "y": 0.91
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.51
      },
      {
        "name": "E",
        "x": 0.99,
        "y": 0.503
      },
      {
        "name": "SE",
        "x": 0.04,
        "y": 1
      }
    ]
  },
  {
    "id": "umum/moon",
    "label": "Moon",
    "category": "Umum",
    "width": 77.05,
    "height": 103.05,
    "background": "M 37.05 0 A 48 48 0 1 0 77.05 92 A 60 60 0 0 1 37.05 0 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.48,
        "y": 0
      },
      {
        "name": "SE",
        "x": 1,
        "y": 0.89
      }
    ]
  },
  {
    "id": "umum/no-symbol",
    "label": "No Symbol",
    "category": "Umum",
    "width": 100,
    "height": 100,
    "background": "M 0 50 A 35 35 0 0 1 100 50 A 35 35 0 0 1 0 50 Z M 78.95 69.7 A 35 35 0 0 0 30.3 21.05 Z M 21.15 30.3 A 35 35 0 0 0 69.7 79 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.145,
        "y": 0.145
      },
      {
        "name": "SW",
        "x": 0.145,
        "y": 0.855
      },
      {
        "name": "NE",
        "x": 0.855,
        "y": 0.145
      },
      {
        "name": "SE",
        "x": 0.855,
        "y": 0.855
      }
    ]
  },
  {
    "id": "umum/octagon",
    "label": "Octagon",
    "category": "Umum",
    "width": 98,
    "height": 98,
    "background": "M 0 29 L 29 0 L 69 0 L 98 29 L 98 69 L 69 98 L 29 98 L 0 69 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "umum/orthogonal-triangle",
    "label": "Orthogonal Triangle",
    "category": "Umum",
    "width": 97,
    "height": 97,
    "background": "M 0 97 L 0 0 L 97 97 Z",
    "foreground": "",
    "connections": [
      {
        "name": "NW",
        "x": 0,
        "y": 0
      },
      {
        "name": "SW",
        "x": 0,
        "y": 1
      },
      {
        "name": "SE",
        "x": 1,
        "y": 1
      },
      {
        "name": "center",
        "x": 0.5,
        "y": 0.5
      }
    ]
  },
  {
    "id": "umum/oval-callout",
    "label": "Oval Callout",
    "category": "Umum",
    "width": 109.43,
    "height": 63.15,
    "background": "M 20.53 46.15 A 49 25 0 1 1 31.53 50.15 A 30 30 0 0 1 9.03 63.15 A 30 30 0 0 0 20.53 46.15 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.045
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.84
      },
      {
        "name": "W",
        "x": 0.045,
        "y": 0.45
      },
      {
        "name": "E",
        "x": 0.945,
        "y": 0.45
      },
      {
        "name": "SW",
        "x": 0.08,
        "y": 1
      }
    ]
  },
  {
    "id": "umum/parallelepiped",
    "label": "Parallelepiped",
    "category": "Umum",
    "width": 97,
    "height": 60,
    "background": "M 0 60 L 23.5 0 L 97 0 L 73.5 60 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0.12,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.88,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.24,
        "y": 0
      },
      {
        "name": "NE",
        "x": 1,
        "y": 0
      },
      {
        "name": "SE",
        "x": 0.76,
        "y": 1
      },
      {
        "name": "SW",
        "x": 0,
        "y": 1
      }
    ]
  },
  {
    "id": "umum/pentagon",
    "label": "Pentagon",
    "category": "Umum",
    "width": 97,
    "height": 90,
    "background": "M 18.5 90 L 0 33 L 48.5 0 L 97 33 L 78.5 90 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.365
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.365
      },
      {
        "name": "SE",
        "x": 0.81,
        "y": 1
      },
      {
        "name": "SW",
        "x": 0.19,
        "y": 1
      }
    ]
  },
  {
    "id": "umum/pointed-oval",
    "label": "Pointed Oval",
    "category": "Umum",
    "width": 50.93,
    "height": 100,
    "background": "M 25.46 0 A 75 75 0 0 0 25.46 100 A 75 75 0 0 0 25.46 0 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0.125,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.875,
        "y": 0.5
      },
      {
        "name": "NE",
        "x": 0.791,
        "y": 0.25
      },
      {
        "name": "SE",
        "x": 0.791,
        "y": 0.75
      },
      {
        "name": "SW",
        "x": 0.209,
        "y": 0.75
      },
      {
        "name": "NW",
        "x": 0.209,
        "y": 0.25
      }
    ]
  },
  {
    "id": "umum/rectangular-callout",
    "label": "Rectangular Callout",
    "category": "Umum",
    "width": 98,
    "height": 60,
    "background": "M 15 43 L 0 43 L 0 0 L 98 0 L 98 43 L 29 43 L 4 60 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.715
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.355
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.355
      },
      {
        "name": "SW",
        "x": 0.04,
        "y": 1
      }
    ]
  },
  {
    "id": "umum/rounded-rectangular-callout",
    "label": "Rounded Rectangular Callout",
    "category": "Umum",
    "width": 98,
    "height": 60,
    "background": "M 15.5 43 L 5 43 A 5 5 0 0 1 0 38 L 0 5 A 5 5 0 0 1 5 0 L 93 0 A 5 5 0 0 1 98 5 L 98 38 A 5 5 0 0 1 93 43 L 29 43 A 30 30 0 0 1 4 60 A 30 30 0 0 0 15.5 43 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.715
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.355
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.355
      },
      {
        "name": "SW",
        "x": 0.04,
        "y": 1
      }
    ]
  },
  {
    "id": "umum/smiley",
    "label": "Smiley",
    "category": "Umum",
    "width": 98,
    "height": 98,
    "background": "M 0 49 A 49 49 0 1 0 98 49 A 49 49 0 1 0 0 49 Z",
    "foreground": "M 11 54 A 38 27 0 1 0 87 54 M 0 0 L 0 0 L 0 0 L 0 0 Z M 16 51 L 6 57 M 82 51 L 92 57 M 24 35 A 3 8 0 1 0 30 35 A 3 8 0 1 0 24 35 Z M 68 35 A 3 8 0 1 0 74 35 A 3 8 0 1 0 68 35 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.145,
        "y": 0.145
      },
      {
        "name": "SW",
        "x": 0.145,
        "y": 0.855
      },
      {
        "name": "NE",
        "x": 0.855,
        "y": 0.145
      },
      {
        "name": "SE",
        "x": 0.855,
        "y": 0.855
      }
    ]
  },
  {
    "id": "umum/star",
    "label": "Star",
    "category": "Umum",
    "width": 95,
    "height": 90,
    "background": "M 0 33 L 36.4 33 L 47.5 0 L 58.6 33 L 95 33 L 66 55.1 L 77.5 90 L 47.5 68.4 L 17.5 90 L 29 55.1 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.76
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.367
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.367
      },
      {
        "name": "SW",
        "x": 0.185,
        "y": 1
      },
      {
        "name": "SE",
        "x": 0.815,
        "y": 1
      }
    ]
  },
  {
    "id": "umum/sun",
    "label": "Sun",
    "category": "Umum",
    "width": 95,
    "height": 95,
    "background": "M 17.5 47.5 A 30 30 0 1 0 77.5 47.5 A 30 30 0 1 0 17.5 47.5 Z",
    "foreground": "M 42.5 14.5 L 47.5 0 L 52.5 14.5 Z M 42.5 80.5 L 47.5 95 L 52.5 80.5 Z M 14.5 42.5 L 0 47.5 L 14.5 52.5 Z M 80.5 42.5 L 95 47.5 L 80.5 52.5 Z M 67.5 20.5 L 81.2 13.9 L 74.5 27.5 Z M 67.5 74.5 L 81.2 81.1 L 74.5 67.5 Z M 27.5 20.5 L 13.8 13.9 L 20.5 27.5 Z M 27.5 74.5 L 13.8 81.1 L 20.5 67.5 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.145,
        "y": 0.145
      },
      {
        "name": "SW",
        "x": 0.145,
        "y": 0.855
      },
      {
        "name": "NE",
        "x": 0.855,
        "y": 0.145
      },
      {
        "name": "SE",
        "x": 0.855,
        "y": 0.855
      }
    ]
  },
  {
    "id": "umum/tick",
    "label": "Tick",
    "category": "Umum",
    "width": 84.4,
    "height": 97.54,
    "background": "M 0.36 66.69 A 12 12 0 0 1 16.36 58.69 A 20 20 0 0 1 26.36 69.69 A 200 200 0 0 1 63.36 5.69 A 18 18 0 0 1 80.36 1.69 A 4.5 4.5 0 0 1 83.36 8.69 A 230 230 0 0 0 35.36 94.69 A 20 20 0 0 1 17.36 94.69 A 100 100 0 0 0 0.36 68.69 A 2 2 0 0 1 0.36 66.69 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.9,
        "y": 0.01
      },
      {
        "name": "S",
        "x": 0.32,
        "y": 0.992
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.7
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.06
      }
    ]
  },
  {
    "id": "umum/trapezoid",
    "label": "Trapezoid",
    "category": "Umum",
    "width": 97,
    "height": 98,
    "background": "M 0 98 L 23.5 0 L 73.5 0 L 97 98 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0.12,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.88,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.24,
        "y": 0
      },
      {
        "name": "SW",
        "x": 0,
        "y": 1
      },
      {
        "name": "NE",
        "x": 0.76,
        "y": 0
      },
      {
        "name": "SE",
        "x": 1,
        "y": 1
      }
    ]
  },
  {
    "id": "umum/wave",
    "label": "Wave",
    "category": "Umum",
    "width": 98,
    "height": 56.7,
    "background": "M 0 8.7 A 20 20 0 0 1 33 8.7 A 20 20 0 0 0 65 8.7 A 20 20 0 0 1 98 8.7 L 98 48.7 A 20 20 0 0 0 65 48.7 A 20 20 0 0 1 33 48.7 A 20 20 0 0 0 0 48.7 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.295
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "umum/x",
    "label": "X",
    "category": "Umum",
    "width": 96,
    "height": 98,
    "background": "M 0 0 L 28 0 L 48 29 L 68 0 L 96 0 L 62 49 L 96 98 L 68 98 L 48 69 L 28 98 L 0 98 L 32 49 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.29
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.71
      },
      {
        "name": "W",
        "x": 0.33,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.65,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0,
        "y": 0
      },
      {
        "name": "SW",
        "x": 0,
        "y": 1
      },
      {
        "name": "NE",
        "x": 1,
        "y": 0
      },
      {
        "name": "SE",
        "x": 1,
        "y": 1
      }
    ]
  },
  {
    "id": "diagram-alir/annotation-1",
    "label": "Annotation 1",
    "category": "Diagram Alir",
    "width": 50,
    "height": 98,
    "background": "M 50 0 L 0 0 L 0 98 L 50 98",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0,
        "y": 0
      },
      {
        "name": "SW",
        "x": 0,
        "y": 1
      },
      {
        "name": "NE",
        "x": 1,
        "y": 0
      },
      {
        "name": "SE",
        "x": 1,
        "y": 1
      }
    ]
  },
  {
    "id": "diagram-alir/annotation-2",
    "label": "Annotation 2",
    "category": "Diagram Alir",
    "width": 100,
    "height": 98,
    "background": "M 100 0 L 50 0 L 50 98 L 100 98",
    "foreground": "M 0 49 L 50 49",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "NE",
        "x": 1,
        "y": 0
      },
      {
        "name": "SE",
        "x": 1,
        "y": 1
      }
    ]
  },
  {
    "id": "diagram-alir/card",
    "label": "Card",
    "category": "Diagram Alir",
    "width": 98,
    "height": 60,
    "background": "M 19 0 L 93 0 A 5 5 0 0 1 98 5 L 98 55 A 5 5 0 0 1 93 60 L 5 60 A 5 5 0 0 1 0 55 L 0 20 L 19 0 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.1,
        "y": 0.16
      },
      {
        "name": "SW",
        "x": 0.015,
        "y": 0.98
      },
      {
        "name": "NE",
        "x": 0.985,
        "y": 0.02
      },
      {
        "name": "SE",
        "x": 0.985,
        "y": 0.98
      }
    ]
  },
  {
    "id": "diagram-alir/collate",
    "label": "Collate",
    "category": "Diagram Alir",
    "width": 96.82,
    "height": 98,
    "background": "M 92.41 0 A 6 3.5 -15 0 1 95.41 5 L 1.41 93 A 6 3.5 -15 0 0 4.41 98 L 92.41 98 A 6 3.5 15 0 0 95.41 93 L 1.41 5 A 6 3.5 15 0 1 4.41 0 L 92.41 0 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "NW",
        "x": 0,
        "y": 0.02
      },
      {
        "name": "SW",
        "x": 0,
        "y": 0.98
      },
      {
        "name": "NE",
        "x": 1,
        "y": 0.02
      },
      {
        "name": "SE",
        "x": 1,
        "y": 0.98
      }
    ]
  },
  {
    "id": "diagram-alir/data",
    "label": "Data",
    "category": "Diagram Alir",
    "width": 98.77,
    "height": 60.24,
    "background": "M 19.37 5.12 A 6 12 0 0 1 24.37 0.12 L 93.37 0.12 A 5 4 0 0 1 98.37 5.12 L 79.37 55.12 A 6 12 0 0 1 74.37 60.12 L 4.37 60.12 A 5 4 0 0 1 0.37 55.12 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0.095,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.905,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.23,
        "y": 0.02
      },
      {
        "name": "SW",
        "x": 0.015,
        "y": 0.98
      },
      {
        "name": "NE",
        "x": 0.985,
        "y": 0.02
      },
      {
        "name": "SE",
        "x": 0.77,
        "y": 0.98
      }
    ]
  },
  {
    "id": "diagram-alir/database",
    "label": "Database",
    "category": "Diagram Alir",
    "width": 60,
    "height": 60,
    "background": "M 0 50 L 0 10 A 30 10 0 0 1 60 10 L 60 50 A 30 10 0 0 1 0 50 Z",
    "foreground": "M 0 10 A 30 10 0 0 0 60 10",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0,
        "y": 0.15
      },
      {
        "name": "SW",
        "x": 0,
        "y": 0.85
      },
      {
        "name": "NE",
        "x": 1,
        "y": 0.15
      },
      {
        "name": "SE",
        "x": 1,
        "y": 0.85
      }
    ]
  },
  {
    "id": "diagram-alir/decision",
    "label": "Decision",
    "category": "Diagram Alir",
    "width": 100,
    "height": 100,
    "background": "M 50 0 L 100 50 L 50 100 L 0 50 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "diagram-alir/delay",
    "label": "Delay",
    "category": "Diagram Alir",
    "width": 98.25,
    "height": 60,
    "background": "M 0 5 A 5 5 0 0 1 5 0 L 79 0 A 33 33 0 0 1 79 60 L 5 60 A 5 5 0 0 1 0 55 L 0 5 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.02,
        "y": 0.015
      },
      {
        "name": "SW",
        "x": 0.02,
        "y": 0.985
      },
      {
        "name": "NE",
        "x": 0.81,
        "y": 0
      },
      {
        "name": "SE",
        "x": 0.81,
        "y": 1
      }
    ]
  },
  {
    "id": "diagram-alir/direct-data",
    "label": "Direct Data",
    "category": "Diagram Alir",
    "width": 98,
    "height": 60,
    "background": "M 9 0 L 89 0 A 9 30 0 1 1 89 60 L 9 60 A 9 30 0 1 1 9 0 Z",
    "foreground": "M 89 0 A 9 30 0 1 0 89 60",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.08,
        "y": 0
      },
      {
        "name": "SW",
        "x": 0.08,
        "y": 1
      },
      {
        "name": "NE",
        "x": 0.91,
        "y": 0
      },
      {
        "name": "SE",
        "x": 0.91,
        "y": 1
      }
    ]
  },
  {
    "id": "diagram-alir/display",
    "label": "Display",
    "category": "Diagram Alir",
    "width": 98.25,
    "height": 60,
    "background": "M 0 30 A 60 60 0 0 1 39 0 L 79 0 A 33 33 0 0 1 79 60 L 39 60 A 60 60 0 0 1 0 30 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.2,
        "y": 0.14
      },
      {
        "name": "SW",
        "x": 0.2,
        "y": 0.86
      },
      {
        "name": "NE",
        "x": 0.92,
        "y": 0.14
      },
      {
        "name": "SE",
        "x": 0.92,
        "y": 0.86
      }
    ]
  },
  {
    "id": "diagram-alir/document",
    "label": "Document",
    "category": "Diagram Alir",
    "width": 98,
    "height": 60.9,
    "background": "M 0 5 A 5 5 0 0 1 5 0 L 93 0 A 5 5 0 0 1 98 5 L 98 55 A 70 70 0 0 0 49 55 A 70 70 0 0 1 0 55 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.9
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.02,
        "y": 0.015
      },
      {
        "name": "SW",
        "x": 0,
        "y": 0.9
      },
      {
        "name": "NE",
        "x": 0.98,
        "y": 0.015
      },
      {
        "name": "SE",
        "x": 1,
        "y": 0.9
      }
    ]
  },
  {
    "id": "diagram-alir/extract-or-measurement",
    "label": "Extract or Measurement",
    "category": "Diagram Alir",
    "width": 95.01,
    "height": 60.84,
    "background": "M 3.5 60.84 L 91.5 60.84 A 3.5 3.5 0 0 0 94.5 55.84 L 49.5 0.84 A 3.5 3.5 0 0 0 45.5 0.84 L 0.5 55.84 A 3.5 3.5 0 0 0 3.5 60.84 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0.22,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.78,
        "y": 0.5
      },
      {
        "name": "SW",
        "x": 0.01,
        "y": 0.97
      },
      {
        "name": "SE",
        "x": 0.99,
        "y": 0.97
      }
    ]
  },
  {
    "id": "diagram-alir/internal-storage",
    "label": "Internal Storage",
    "category": "Diagram Alir",
    "width": 70,
    "height": 70,
    "background": "M 7.143 0 L 62.857 0 A 7.143 7.143 0 0 1 70 7.143 L 70 62.857 A 7.143 7.143 0 0 1 62.857 70 L 7.143 70 A 7.143 7.143 0 0 1 0 62.857 L 0 7.143 A 7.143 7.143 0 0 1 7.143 0 Z",
    "foreground": "M 0 15 L 70 15 M 15 0 L 15 70",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.02,
        "y": 0.015
      },
      {
        "name": "SW",
        "x": 0.02,
        "y": 0.985
      },
      {
        "name": "NE",
        "x": 0.98,
        "y": 0.015
      },
      {
        "name": "SE",
        "x": 0.98,
        "y": 0.985
      }
    ]
  },
  {
    "id": "diagram-alir/loop-limit",
    "label": "Loop Limit",
    "category": "Diagram Alir",
    "width": 98,
    "height": 60,
    "background": "M 19 0 L 79 0 L 98 20 L 98 55 A 5 5 0 0 1 93 60 L 5 60 A 5 5 0 0 1 0 55 L 0 20 L 19 0 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.1,
        "y": 0.15
      },
      {
        "name": "SW",
        "x": 0.02,
        "y": 0.985
      },
      {
        "name": "NE",
        "x": 0.9,
        "y": 0.15
      },
      {
        "name": "SE",
        "x": 0.98,
        "y": 0.985
      }
    ]
  },
  {
    "id": "diagram-alir/manual-input",
    "label": "Manual Input",
    "category": "Diagram Alir",
    "width": 98.05,
    "height": 60,
    "background": "M 0 28.73 A 5 5 0 0 1 3.7 24 L 91.7 0.17 A 5 5 0 0 1 98 5 L 98 55 A 5 5 0 0 1 94 60 L 5 60 A 5 5 0 0 1 0 55 L 0 28.73 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.195
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "SW",
        "x": 0.02,
        "y": 0.985
      },
      {
        "name": "NE",
        "x": 0.98,
        "y": 0.015
      },
      {
        "name": "SE",
        "x": 0.98,
        "y": 0.985
      }
    ]
  },
  {
    "id": "diagram-alir/manual-operation",
    "label": "Manual Operation",
    "category": "Diagram Alir",
    "width": 98.79,
    "height": 60.04,
    "background": "M 0.39 5.04 A 5 4 0 0 1 5.39 0.04 L 93.39 0.04 A 5 4 0 0 1 98.39 5.04 L 79.39 55.04 A 6.5 6.5 0 0 1 74.39 60.04 L 24.39 60.04 A 6.5 6.5 0 0 1 19.39 55.04 L 0.39 5.04 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0.1,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.9,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.02,
        "y": 0.015
      },
      {
        "name": "SW",
        "x": 0.22,
        "y": 0.985
      },
      {
        "name": "NE",
        "x": 0.98,
        "y": 0.015
      },
      {
        "name": "SE",
        "x": 0.78,
        "y": 0.985
      }
    ]
  },
  {
    "id": "diagram-alir/merge-or-storage",
    "label": "Merge or Storage",
    "category": "Diagram Alir",
    "width": 95.01,
    "height": 60.84,
    "background": "M 3.5 0 L 91.5 0 A 3.5 3.5 0 0 1 94.5 5 L 49.5 60 A 3.5 3.5 0 0 1 45.5 60 L 0.5 5 A 3.5 3.5 0 0 1 3.5 0 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0.224,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.776,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.013,
        "y": 0.017
      },
      {
        "name": "NE",
        "x": 0.987,
        "y": 0.017
      }
    ]
  },
  {
    "id": "diagram-alir/multi-document",
    "label": "Multi-Document",
    "category": "Diagram Alir",
    "width": 88,
    "height": 60.28,
    "background": "M 10 5 A 5 5 0 0 1 15 0 L 83 0 A 5 5 0 0 1 88 5 L 88 45 A 50 50 0 0 0 49 45 A 50 50 0 0 1 10 45 Z",
    "foreground": "M 5 10 A 5 5 0 0 1 10 5 L 78 5 A 5 5 0 0 1 83 10 L 83 50 A 50 50 0 0 0 44 50 A 50 50 0 0 1 5 50 Z M 0 15 A 5 5 0 0 1 5 10 L 73 10 A 5 5 0 0 1 78 15 L 78 55 A 50 50 0 0 0 39 55 A 50 50 0 0 1 0 55 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.88
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.08,
        "y": 0.1
      },
      {
        "name": "SW",
        "x": 0,
        "y": 0.91
      },
      {
        "name": "NE",
        "x": 0.98,
        "y": 0.02
      },
      {
        "name": "SE",
        "x": 0.885,
        "y": 0.91
      }
    ]
  },
  {
    "id": "diagram-alir/off-page-reference",
    "label": "Off-page Reference",
    "category": "Diagram Alir",
    "width": 60,
    "height": 60,
    "background": "M 0 0 L 60 0 L 60 30 L 30 60 L 0 30 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0,
        "y": 0
      },
      {
        "name": "NE",
        "x": 1,
        "y": 0
      }
    ]
  },
  {
    "id": "diagram-alir/on-page-reference",
    "label": "On-page Reference",
    "category": "Diagram Alir",
    "width": 60,
    "height": 60,
    "background": "M 0 30 A 30 30 0 1 0 60 30 A 30 30 0 1 0 0 30 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.145,
        "y": 0.145
      },
      {
        "name": "SW",
        "x": 0.145,
        "y": 0.855
      },
      {
        "name": "NE",
        "x": 0.855,
        "y": 0.145
      },
      {
        "name": "SE",
        "x": 0.855,
        "y": 0.855
      }
    ]
  },
  {
    "id": "diagram-alir/or",
    "label": "Or",
    "category": "Diagram Alir",
    "width": 70,
    "height": 70,
    "background": "M 0 35 A 35 35 0 1 0 70 35 A 35 35 0 1 0 0 35 Z",
    "foreground": "M 10 60 L 60 10 M 10 10 L 60 60",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.145,
        "y": 0.145
      },
      {
        "name": "SW",
        "x": 0.145,
        "y": 0.855
      },
      {
        "name": "NE",
        "x": 0.855,
        "y": 0.145
      },
      {
        "name": "SE",
        "x": 0.855,
        "y": 0.855
      }
    ]
  },
  {
    "id": "diagram-alir/or-2",
    "label": "Or 2",
    "category": "Diagram Alir",
    "width": 70,
    "height": 70,
    "background": "M 0 35 A 35 35 0 1 0 70 35 A 35 35 0 1 0 0 35 Z",
    "foreground": "M 0 35 L 70 35 M 35 0 L 35 70",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.145,
        "y": 0.145
      },
      {
        "name": "SW",
        "x": 0.145,
        "y": 0.855
      },
      {
        "name": "NE",
        "x": 0.855,
        "y": 0.145
      },
      {
        "name": "SE",
        "x": 0.855,
        "y": 0.855
      }
    ]
  },
  {
    "id": "diagram-alir/paper-tape",
    "label": "Paper Tape",
    "category": "Diagram Alir",
    "width": 98,
    "height": 61.81,
    "background": "M 0 5.9 A 70 70 0 0 0 49 5.9 A 70 70 0 0 1 98 5.9 L 98 55.9 A 70 70 0 0 0 49 55.9 A 70 70 0 0 1 0 55.9 L 0 5.9 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.09
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.91
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0,
        "y": 0.09
      },
      {
        "name": "SW",
        "x": 0,
        "y": 0.91
      },
      {
        "name": "NE",
        "x": 1,
        "y": 0.09
      },
      {
        "name": "SE",
        "x": 1,
        "y": 0.91
      }
    ]
  },
  {
    "id": "diagram-alir/parallel-mode",
    "label": "Parallel Mode",
    "category": "Diagram Alir",
    "width": 94,
    "height": 40,
    "background": "M 47 15 L 52 20 L 47 25 L 42 20 L 47 15 Z M 27 15 L 32 20 L 27 25 L 22 20 L 27 15 Z M 67 15 L 72 20 L 67 25 L 62 20 L 67 15 Z",
    "foreground": "M 0 0 L 94 0 M 0 40 L 94 40",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "NW",
        "x": 0,
        "y": 0
      },
      {
        "name": "SW",
        "x": 0,
        "y": 1
      },
      {
        "name": "NE",
        "x": 1,
        "y": 0
      },
      {
        "name": "SE",
        "x": 1,
        "y": 1
      }
    ]
  },
  {
    "id": "diagram-alir/predefined-process",
    "label": "Predefined Process",
    "category": "Diagram Alir",
    "width": 98,
    "height": 60,
    "background": "M 6.718 0 L 91.282 0 A 6.718 6.718 0 0 1 98 6.718 L 98 53.282 A 6.718 6.718 0 0 1 91.282 60 L 6.718 60 A 6.718 6.718 0 0 1 0 53.282 L 0 6.718 A 6.718 6.718 0 0 1 6.718 0 Z",
    "foreground": "M 14 0 L 14 60 M 84 0 L 84 60",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.02,
        "y": 0.015
      },
      {
        "name": "SW",
        "x": 0.02,
        "y": 0.985
      },
      {
        "name": "NE",
        "x": 0.98,
        "y": 0.015
      },
      {
        "name": "SE",
        "x": 0.98,
        "y": 0.985
      }
    ]
  },
  {
    "id": "diagram-alir/preparation",
    "label": "Preparation",
    "category": "Diagram Alir",
    "width": 97.11,
    "height": 60,
    "background": "M 20.56 5 A 15 15 0 0 1 31.56 0 L 65.56 0 A 15 15 0 0 1 76.56 5 L 96.56 28 A 5 5 0 0 1 96.56 32 L 76.56 55 A 15 15 0 0 1 65.56 60 L 31.56 60 A 15 15 0 0 1 20.56 55 L 0.56 32 A 5 5 0 0 1 0.56 28 L 20.56 5 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.26,
        "y": 0.02
      },
      {
        "name": "SW",
        "x": 0.26,
        "y": 0.98
      },
      {
        "name": "NE",
        "x": 0.74,
        "y": 0.02
      },
      {
        "name": "SE",
        "x": 0.74,
        "y": 0.98
      }
    ]
  },
  {
    "id": "diagram-alir/process",
    "label": "Process",
    "category": "Diagram Alir",
    "width": 100,
    "height": 100,
    "background": "M 6 0 L 94 0 A 6 6 0 0 1 100 6 L 100 94 A 6 6 0 0 1 94 100 L 6 100 A 6 6 0 0 1 0 94 L 0 6 A 6 6 0 0 1 6 0 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "diagram-alir/sequential-data",
    "label": "Sequential Data",
    "category": "Diagram Alir",
    "width": 99,
    "height": 99,
    "background": "M 0 49.5 A 49.5 49.5 0 1 0 99 49.5 A 49.5 49.5 0 1 0 0 49.5 Z",
    "foreground": "M 49.5 99 L 99 99",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.145,
        "y": 0.145
      },
      {
        "name": "SW",
        "x": 0.145,
        "y": 0.855
      },
      {
        "name": "NE",
        "x": 0.855,
        "y": 0.145
      },
      {
        "name": "SE",
        "x": 1,
        "y": 1
      }
    ]
  },
  {
    "id": "diagram-alir/sort",
    "label": "Sort",
    "category": "Diagram Alir",
    "width": 98,
    "height": 98,
    "background": "M 51 1 L 97 47 A 2.5 2.5 0 0 1 97 51 L 51 97 A 2.5 2.5 0 0 1 47 97 L 1 51 A 2.5 2.5 0 0 1 1 47 L 47 1 A 2.5 2.5 0 0 1 51 1 Z",
    "foreground": "M 0 49 L 98 49",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "diagram-alir/start-1",
    "label": "Start 1",
    "category": "Diagram Alir",
    "width": 99,
    "height": 60,
    "background": "M 0 30 A 49.5 30 0 1 0 99 30 A 49.5 30 0 1 0 0 30 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.145,
        "y": 0.145
      },
      {
        "name": "SW",
        "x": 0.145,
        "y": 0.855
      },
      {
        "name": "NE",
        "x": 0.855,
        "y": 0.145
      },
      {
        "name": "SE",
        "x": 0.855,
        "y": 0.855
      }
    ]
  },
  {
    "id": "diagram-alir/start-2",
    "label": "Start 2",
    "category": "Diagram Alir",
    "width": 99,
    "height": 99,
    "background": "M 0 49.5 A 49.5 49.5 0 1 0 99 49.5 A 49.5 49.5 0 1 0 0 49.5 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.145,
        "y": 0.145
      },
      {
        "name": "SW",
        "x": 0.145,
        "y": 0.855
      },
      {
        "name": "NE",
        "x": 0.855,
        "y": 0.145
      },
      {
        "name": "SE",
        "x": 0.855,
        "y": 0.855
      }
    ]
  },
  {
    "id": "diagram-alir/stored-data",
    "label": "Stored Data",
    "category": "Diagram Alir",
    "width": 96.51,
    "height": 60,
    "background": "M 10 0 L 96 0 A 1.5 1.5 0 0 1 96 2 A 10 30 0 0 0 96 58 A 1.5 1.5 0 0 1 96 60 L 10 60 A 10 30 0 0 1 10 0 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.93,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.1,
        "y": 0
      },
      {
        "name": "SW",
        "x": 0.1,
        "y": 1
      },
      {
        "name": "NE",
        "x": 0.995,
        "y": 0.01
      },
      {
        "name": "SE",
        "x": 0.995,
        "y": 0.99
      }
    ]
  },
  {
    "id": "diagram-alir/summing-function",
    "label": "Summing Function",
    "category": "Diagram Alir",
    "width": 70,
    "height": 70,
    "background": "M 0 35 A 35 35 0 1 0 70 35 A 35 35 0 1 0 0 35 Z",
    "foreground": "M 0 35 L 70 35 M 35 0 L 35 70",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.145,
        "y": 0.145
      },
      {
        "name": "SW",
        "x": 0.145,
        "y": 0.855
      },
      {
        "name": "NE",
        "x": 0.855,
        "y": 0.145
      },
      {
        "name": "SE",
        "x": 0.855,
        "y": 0.855
      }
    ]
  },
  {
    "id": "diagram-alir/summing-junction",
    "label": "Summing Junction",
    "category": "Diagram Alir",
    "width": 70,
    "height": 70,
    "background": "M 0 35 A 35 35 0 1 0 70 35 A 35 35 0 1 0 0 35 Z",
    "foreground": "M 10 60 L 60 10 M 10 10 L 60 60",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.145,
        "y": 0.145
      },
      {
        "name": "SW",
        "x": 0.145,
        "y": 0.855
      },
      {
        "name": "NE",
        "x": 0.855,
        "y": 0.145
      },
      {
        "name": "SE",
        "x": 0.855,
        "y": 0.855
      }
    ]
  },
  {
    "id": "diagram-alir/terminator",
    "label": "Terminator",
    "category": "Diagram Alir",
    "width": 98,
    "height": 60,
    "background": "M 30 0 L 68 0 A 30 30 0 0 1 68 60 L 30 60 A 30 30 0 0 1 30 0 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.11,
        "y": 0.11
      },
      {
        "name": "SW",
        "x": 0.11,
        "y": 0.89
      },
      {
        "name": "NE",
        "x": 0.89,
        "y": 0.11
      },
      {
        "name": "SE",
        "x": 0.89,
        "y": 0.89
      }
    ]
  },
  {
    "id": "diagram-alir/transfer",
    "label": "Transfer",
    "category": "Diagram Alir",
    "width": 97.5,
    "height": 70,
    "background": "M 0 20 L 59 20 L 59 0 L 97.5 35 L 59 70 L 59 50 L 0 50 Z",
    "foreground": "",
    "connections": [
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "panah/arrow-down",
    "label": "Arrow Down",
    "category": "Panah",
    "width": 70,
    "height": 97.5,
    "background": "M 20 0 L 20 59 L 0 59 L 35 97.5 L 70 59 L 50 59 L 50 0 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      }
    ]
  },
  {
    "id": "panah/arrow-left",
    "label": "Arrow Left",
    "category": "Panah",
    "width": 97.5,
    "height": 70,
    "background": "M 97.5 20 L 38.5 20 L 38.5 0 L 0 35 L 38.5 70 L 38.5 50 L 97.5 50 Z",
    "foreground": "",
    "connections": [
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "panah/arrow-right",
    "label": "Arrow Right",
    "category": "Panah",
    "width": 97.5,
    "height": 70,
    "background": "M 0 20 L 59 20 L 59 0 L 97.5 35 L 59 70 L 59 50 L 0 50 Z",
    "foreground": "",
    "connections": [
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "panah/arrow-up",
    "label": "Arrow Up",
    "category": "Panah",
    "width": 70,
    "height": 97.5,
    "background": "M 20 97.5 L 20 38.5 L 0 38.5 L 35 0 L 70 38.5 L 50 38.5 L 50 97.5 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      }
    ]
  },
  {
    "id": "panah/bent-left-arrow",
    "label": "Bent Left Arrow",
    "category": "Panah",
    "width": 97.01,
    "height": 97,
    "background": "M 68 97 L 68 48 A 5 5 0 0 0 63 43 L 38 43 L 38 56 L 0 28 L 38 0 L 38 13 L 63 13 A 35 35 0 0 1 97 48 L 97 97 Z",
    "foreground": "",
    "connections": [
      {
        "name": "S",
        "x": 0.85,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.29
      }
    ]
  },
  {
    "id": "panah/bent-right-arrow",
    "label": "Bent Right Arrow",
    "category": "Panah",
    "width": 97.01,
    "height": 97,
    "background": "M 29.01 97 L 29.01 48 A 5 5 0 0 1 34.01 43 L 59.01 43 L 59.01 56 L 97.01 28 L 59.01 0 L 59.01 13 L 34.01 13 A 35 35 0 0 0 0.01 48 L 0.01 97 Z",
    "foreground": "",
    "connections": [
      {
        "name": "S",
        "x": 0.15,
        "y": 1
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.29
      }
    ]
  },
  {
    "id": "panah/bent-up-arrow",
    "label": "Bent Up Arrow",
    "category": "Panah",
    "width": 97,
    "height": 83.5,
    "background": "M 0 53.5 L 54 53.5 L 54 23.5 L 42 23.5 L 69 0 L 97 23.5 L 84 23.5 L 84 83.5 L 0 83.5 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.71,
        "y": 0
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.82
      }
    ]
  },
  {
    "id": "panah/callout-double-arrow",
    "label": "Callout Double Arrow",
    "category": "Panah",
    "width": 50,
    "height": 97.5,
    "background": "M 15 24 L 15 19 L 6 19 L 25 0 L 44 19 L 35 19 L 35 24 L 50 24 L 50 74 L 35 74 L 35 79 L 44 79 L 25 97.5 L 6 79 L 15 79 L 15 74 L 0 74 L 0 24 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      }
    ]
  },
  {
    "id": "panah/callout-quad-arrow",
    "label": "Callout Quad Arrow",
    "category": "Panah",
    "width": 97,
    "height": 97,
    "background": "M 38.5 23.5 L 38.5 18.5 L 29.5 18.5 L 48.5 0 L 67.5 18.5 L 58.5 18.5 L 58.5 23.5 L 73.5 23.5 L 73.5 38.5 L 78.5 38.5 L 78.5 29.5 L 97 48.5 L 78.5 67.5 L 78.5 58.5 L 73.5 58.5 L 73.5 73.5 L 58.5 73.5 L 58.5 78.5 L 67.5 78.5 L 48.5 97 L 29.5 78.5 L 38.5 78.5 L 38.5 73.5 L 23.5 73.5 L 23.5 58.5 L 18.5 58.5 L 18.5 67.5 L 0 48.5 L 18.5 29.5 L 18.5 38.5 L 23.5 38.5 L 23.5 23.5 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "panah/callout-up-arrow",
    "label": "Callout Up Arrow",
    "category": "Panah",
    "width": 60,
    "height": 98,
    "background": "M 20 39 L 20 19 L 11 19 L 30 0 L 49 19 L 40 19 L 40 39 L 60 39 L 60 98 L 0 98 L 0 39 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      }
    ]
  },
  {
    "id": "panah/chevron-arrow",
    "label": "Chevron Arrow",
    "category": "Panah",
    "width": 96,
    "height": 60,
    "background": "M 30 30 L 0 0 L 66 0 L 96 30 L 66 60 L 0 60 Z",
    "foreground": "",
    "connections": [
      {
        "name": "W",
        "x": 0.31,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "panah/circular-arrow",
    "label": "Circular Arrow",
    "category": "Panah",
    "width": 97,
    "height": 69.5,
    "background": "M 0 44.5 A 44.5 44.5 0 0 1 89 44.5 L 97 44.5 L 77 69.5 L 57 44.5 L 65 44.5 A 20.5 20.5 0 0 0 24 44.5 Z",
    "foreground": "",
    "connections": [
      {
        "name": "SW",
        "x": 0.12,
        "y": 0.64
      },
      {
        "name": "SE",
        "x": 0.794,
        "y": 1
      }
    ]
  },
  {
    "id": "panah/jump-in-arrow-1",
    "label": "Jump-in Arrow 1",
    "category": "Panah",
    "width": 96,
    "height": 99.41,
    "background": "M 30 60.41 L 48 60.41 A 60 60 0 0 0 0 2.41 A 75 75 0 0 1 78 60.41 L 96 60.41 L 63 99.41 Z",
    "foreground": "",
    "connections": [
      {
        "name": "NW",
        "x": 0,
        "y": 0.024
      },
      {
        "name": "S",
        "x": 0.657,
        "y": 1
      }
    ]
  },
  {
    "id": "panah/jump-in-arrow-2",
    "label": "Jump-in Arrow 2",
    "category": "Panah",
    "width": 96,
    "height": 99.41,
    "background": "M 66 60.41 L 48 60.41 A 60 60 0 0 1 96 2.41 A 75 75 0 0 0 18 60.41 L 0 60.41 L 33 99.41 Z",
    "foreground": "",
    "connections": [
      {
        "name": "NE",
        "x": 1,
        "y": 0.024
      },
      {
        "name": "S",
        "x": 0.343,
        "y": 1
      }
    ]
  },
  {
    "id": "panah/left-and-up-arrow",
    "label": "Left and Up Arrow",
    "category": "Panah",
    "width": 96.5,
    "height": 96.5,
    "background": "M 23.5 53.5 L 53.5 53.5 L 53.5 23.5 L 41.5 23.5 L 68.5 0 L 96.5 23.5 L 83.5 23.5 L 83.5 83.5 L 23.5 83.5 L 23.5 96.5 L 0 68.5 L 23.5 41.5 Z",
    "foreground": "",
    "connections": [
      {
        "name": "W",
        "x": 0,
        "y": 0.71
      },
      {
        "name": "N",
        "x": 0.71,
        "y": 0
      }
    ]
  },
  {
    "id": "panah/left-sharp-edged-head-arrow",
    "label": "Left Sharp Edged Head Arrow",
    "category": "Panah",
    "width": 97.5,
    "height": 60,
    "background": "M 97.5 20 L 18.5 20 L 30.5 0 L 18.5 0 L 0 30 L 18.5 60 L 30.5 60 L 18.5 40 L 97.5 40 Z",
    "foreground": "",
    "connections": [
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "panah/notched-signal-in-arrow",
    "label": "Notched Signal-in Arrow",
    "category": "Panah",
    "width": 96.5,
    "height": 30,
    "background": "M 0 0 L 83 0 L 96.5 15 L 83 30 L 0 30 L 13 15 Z",
    "foreground": "",
    "connections": [
      {
        "name": "W",
        "x": 0.13,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "panah/quad-arrow",
    "label": "Quad Arrow",
    "category": "Panah",
    "width": 97.5,
    "height": 97.5,
    "background": "M 39 39 L 39 19 L 30 19 L 49 0 L 68 19 L 59 19 L 59 39 L 79 39 L 79 30 L 97.5 49 L 79 68 L 79 59 L 59 59 L 59 79 L 68 79 L 49 97.5 L 30 79 L 39 79 L 39 59 L 19 59 L 19 68 L 0 49 L 19 30 L 19 39 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "panah/right-notched-arrow",
    "label": "Right Notched Arrow",
    "category": "Panah",
    "width": 96.5,
    "height": 70,
    "background": "M 0 20 L 58 20 L 58 0 L 96.5 35 L 58 70 L 58 50 L 0 50 L 13 35 Z",
    "foreground": "",
    "connections": [
      {
        "name": "W",
        "x": 0.13,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "panah/sharp-edged-arrow",
    "label": "Sharp Edged Arrow",
    "category": "Panah",
    "width": 97.5,
    "height": 60,
    "background": "M 97.5 20 L 18.5 20 L 27.5 5 L 18.5 0 L 0 30 L 18.5 60 L 27.5 55 L 18.5 40 L 97.5 40 Z",
    "foreground": "",
    "connections": [
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "panah/signal-in-arrow",
    "label": "Signal-in Arrow",
    "category": "Panah",
    "width": 97.5,
    "height": 30,
    "background": "M 0 0 L 84 0 L 97.5 15 L 84 30 L 0 30 Z",
    "foreground": "",
    "connections": [
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "panah/slender-left-arrow",
    "label": "Slender Left Arrow",
    "category": "Panah",
    "width": 97.5,
    "height": 60,
    "background": "M 97.5 20 L 18.5 20 L 18.5 0 L 0 30 L 18.5 60 L 18.5 40 L 97.5 40 Z",
    "foreground": "",
    "connections": [
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "panah/slender-two-way-arrow",
    "label": "Slender Two Way Arrow",
    "category": "Panah",
    "width": 97.5,
    "height": 60,
    "background": "M 78.5 20 L 18.5 20 L 18.5 0 L 0 30 L 18.5 60 L 18.5 40 L 78.5 40 L 78.5 60 L 97.5 30 L 78.5 0 Z",
    "foreground": "",
    "connections": [
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "panah/slender-wide-tailed-arrow",
    "label": "Slender Wide Tailed Arrow",
    "category": "Panah",
    "width": 96.5,
    "height": 60,
    "background": "M 58.5 20 L 18.5 20 L 18.5 0 L 0 30 L 18.5 60 L 18.5 40 L 58.5 40 L 73.5 60 L 96.5 60 L 76.5 30 L 96.5 0 L 73.5 0 Z",
    "foreground": "",
    "connections": [
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.8,
        "y": 0.5
      }
    ]
  },
  {
    "id": "panah/striped-arrow",
    "label": "Striped Arrow",
    "category": "Panah",
    "width": 97.5,
    "height": 70,
    "background": "M 24 20 L 59 20 L 59 0 L 97.5 35 L 59 70 L 59 50 L 24 50 Z",
    "foreground": "M 8 20 L 20 20 L 20 50 L 8 50 Z M 0 20 L 4 20 L 4 50 L 0 50 Z",
    "connections": [
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "panah/stylised-notched-arrow",
    "label": "Stylised Notched Arrow",
    "category": "Panah",
    "width": 96.5,
    "height": 60,
    "background": "M 0 5 L 68 20 L 58 0 L 96.5 30 L 58 60 L 68 45 L 0 55 L 13 30 Z",
    "foreground": "",
    "connections": [
      {
        "name": "W",
        "x": 0.13,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "panah/triad-arrow",
    "label": "Triad Arrow",
    "category": "Panah",
    "width": 97.5,
    "height": 68,
    "background": "M 39 39 L 39 19 L 30 19 L 49 0 L 68 19 L 59 19 L 59 39 L 79 39 L 79 30 L 97.5 49 L 79 68 L 79 59 L 39 59 L 19 59 L 19 68 L 0 49 L 19 30 L 19 39 Z",
    "foreground": "",
    "connections": [
      {
        "name": "W",
        "x": 0,
        "y": 0.72
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.72
      },
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      }
    ]
  },
  {
    "id": "panah/two-way-arrow-horizontal",
    "label": "Two Way Arrow Horizontal",
    "category": "Panah",
    "width": 96,
    "height": 60,
    "background": "M 63 15 L 63 0 L 96 30 L 63 60 L 63 45 L 33 45 L 33 60 L 0 30 L 33 0 L 33 15 Z",
    "foreground": "",
    "connections": [
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "panah/two-way-arrow-vertical",
    "label": "Two Way Arrow Vertical",
    "category": "Panah",
    "width": 60,
    "height": 96,
    "background": "M 15 63 L 0 63 L 30 96 L 60 63 L 45 63 L 45 33 L 60 33 L 30 0 L 0 33 L 15 33 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      }
    ]
  },
  {
    "id": "panah/u-turn-arrow",
    "label": "U Turn Arrow",
    "category": "Panah",
    "width": 97,
    "height": 98,
    "background": "M 0 44.5 A 44.5 44.5 0 0 1 89 44.5 L 97 44.5 L 77 69.5 L 57 44.5 L 65 44.5 A 20.5 20.5 0 0 0 24 44.83 L 24 98 L 0 98 Z",
    "foreground": "",
    "connections": [
      {
        "name": "SW",
        "x": 0.12,
        "y": 1
      },
      {
        "name": "SE",
        "x": 0.792,
        "y": 0.71
      }
    ]
  },
  {
    "id": "panah/u-turn-down-arrow",
    "label": "U Turn Down Arrow",
    "category": "Panah",
    "width": 97,
    "height": 62,
    "background": "M 97 62 L 97 32 A 30 30 0 0 0 33 32 L 46 32 L 23 62 L 0 32 L 13 32 A 32 32 0 0 1 45 0 L 65 0 A 30 30 0 0 0 53 3 A 30 30 0 0 1 78 32 L 78 62 Z",
    "foreground": "",
    "connections": [
      {
        "name": "SE",
        "x": 0.91,
        "y": 1
      },
      {
        "name": "SW",
        "x": 0.237,
        "y": 1
      }
    ]
  },
  {
    "id": "panah/u-turn-left-arrow",
    "label": "U Turn Left Arrow",
    "category": "Panah",
    "width": 62,
    "height": 97,
    "background": "M 0 0 L 30 0 A 30 30 0 0 1 30 64 L 30 51 L 0 74 L 30 97 L 30 84 A 32 32 0 0 0 62 52 L 62 32 A 30 30 0 0 1 59 44 A 30 30 0 0 0 30 19 L 0 19 Z",
    "foreground": "",
    "connections": [
      {
        "name": "SW",
        "x": 0,
        "y": 0.76
      },
      {
        "name": "NW",
        "x": 0,
        "y": 0.1
      }
    ]
  },
  {
    "id": "panah/u-turn-right-arrow",
    "label": "U Turn Right Arrow",
    "category": "Panah",
    "width": 62,
    "height": 97,
    "background": "M 62 0 L 32 0 A 30 30 0 0 0 32 64 L 32 51 L 62 74 L 32 97 L 32 84 A 32 32 0 0 1 0 52 L 0 32 A 30 30 0 0 0 3 44 A 30 30 0 0 1 32 19 L 62 19 Z",
    "foreground": "",
    "connections": [
      {
        "name": "SW",
        "x": 1,
        "y": 0.76
      },
      {
        "name": "NW",
        "x": 1,
        "y": 0.1
      }
    ]
  },
  {
    "id": "panah/u-turn-up-arrow",
    "label": "U Turn Up Arrow",
    "category": "Panah",
    "width": 97,
    "height": 62,
    "background": "M 97 0 L 97 30 A 30 30 0 0 1 33 30 L 46 30 L 23 0 L 0 30 L 13 30 A 32 32 0 0 0 45 62 L 65 62 A 30 30 0 0 1 53 59 A 30 30 0 0 0 78 30 L 78 0 Z",
    "foreground": "",
    "connections": [
      {
        "name": "NE",
        "x": 0.91,
        "y": 0
      },
      {
        "name": "NW",
        "x": 0.237,
        "y": 0
      }
    ]
  }
];
