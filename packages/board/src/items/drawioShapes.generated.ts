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
    "id": "stencil-basic/4-point-star",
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
    "id": "stencil-basic/6-point-star",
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
    "id": "stencil-basic/8-point-star",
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
    "id": "stencil-basic/banner",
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
    "id": "stencil-basic/cloud-callout",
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
    "id": "stencil-basic/cloud-rect",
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
    "id": "stencil-basic/cone",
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
    "id": "stencil-basic/cross",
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
    "id": "stencil-basic/document",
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
    "id": "stencil-basic/flash",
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
    "id": "stencil-basic/half-circle",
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
    "id": "stencil-basic/heart",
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
    "id": "stencil-basic/loud-callout",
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
    "id": "stencil-basic/moon",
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
    "id": "stencil-basic/no-symbol",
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
    "id": "stencil-basic/octagon",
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
    "id": "stencil-basic/orthogonal-triangle",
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
    "id": "stencil-basic/oval-callout",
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
    "id": "stencil-basic/parallelepiped",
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
    "id": "stencil-basic/pentagon",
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
    "id": "stencil-basic/pointed-oval",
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
    "id": "stencil-basic/rectangular-callout",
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
    "id": "stencil-basic/rounded-rectangular-callout",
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
    "id": "stencil-basic/smiley",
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
    "id": "stencil-basic/star",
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
    "id": "stencil-basic/sun",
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
    "id": "stencil-basic/tick",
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
    "id": "stencil-basic/trapezoid",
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
    "id": "stencil-basic/wave",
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
    "id": "stencil-basic/x",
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
    "id": "stencil-flowchart/annotation-1",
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
    "id": "stencil-flowchart/annotation-2",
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
    "id": "stencil-flowchart/card",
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
    "id": "stencil-flowchart/collate",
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
    "id": "stencil-flowchart/data",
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
    "id": "stencil-flowchart/database",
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
    "id": "stencil-flowchart/decision",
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
    "id": "stencil-flowchart/delay",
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
    "id": "stencil-flowchart/direct-data",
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
    "id": "stencil-flowchart/display",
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
    "id": "stencil-flowchart/document",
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
    "id": "stencil-flowchart/extract-or-measurement",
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
    "id": "stencil-flowchart/internal-storage",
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
    "id": "stencil-flowchart/loop-limit",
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
    "id": "stencil-flowchart/manual-input",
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
    "id": "stencil-flowchart/manual-operation",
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
    "id": "stencil-flowchart/merge-or-storage",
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
    "id": "stencil-flowchart/multi-document",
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
    "id": "stencil-flowchart/off-page-reference",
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
    "id": "stencil-flowchart/on-page-reference",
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
    "id": "stencil-flowchart/or",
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
    "id": "stencil-flowchart/or-2",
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
    "id": "stencil-flowchart/paper-tape",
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
    "id": "stencil-flowchart/parallel-mode",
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
    "id": "stencil-flowchart/predefined-process",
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
    "id": "stencil-flowchart/preparation",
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
    "id": "stencil-flowchart/process",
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
    "id": "stencil-flowchart/sequential-data",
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
    "id": "stencil-flowchart/sort",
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
    "id": "stencil-flowchart/start-1",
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
    "id": "stencil-flowchart/start-2",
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
    "id": "stencil-flowchart/stored-data",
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
    "id": "stencil-flowchart/summing-function",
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
    "id": "stencil-flowchart/summing-junction",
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
    "id": "stencil-flowchart/terminator",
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
    "id": "stencil-flowchart/transfer",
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
    "id": "stencil-arrows/arrow-down",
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
    "id": "stencil-arrows/arrow-left",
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
    "id": "stencil-arrows/arrow-right",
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
    "id": "stencil-arrows/arrow-up",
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
    "id": "stencil-arrows/bent-left-arrow",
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
    "id": "stencil-arrows/bent-right-arrow",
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
    "id": "stencil-arrows/bent-up-arrow",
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
    "id": "stencil-arrows/callout-double-arrow",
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
    "id": "stencil-arrows/callout-quad-arrow",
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
    "id": "stencil-arrows/callout-up-arrow",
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
    "id": "stencil-arrows/chevron-arrow",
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
    "id": "stencil-arrows/circular-arrow",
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
    "id": "stencil-arrows/jump-in-arrow-1",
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
    "id": "stencil-arrows/jump-in-arrow-2",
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
    "id": "stencil-arrows/left-and-up-arrow",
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
    "id": "stencil-arrows/left-sharp-edged-head-arrow",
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
    "id": "stencil-arrows/notched-signal-in-arrow",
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
    "id": "stencil-arrows/quad-arrow",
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
    "id": "stencil-arrows/right-notched-arrow",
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
    "id": "stencil-arrows/sharp-edged-arrow",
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
    "id": "stencil-arrows/signal-in-arrow",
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
    "id": "stencil-arrows/slender-left-arrow",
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
    "id": "stencil-arrows/slender-two-way-arrow",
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
    "id": "stencil-arrows/slender-wide-tailed-arrow",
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
    "id": "stencil-arrows/striped-arrow",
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
    "id": "stencil-arrows/stylised-notched-arrow",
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
    "id": "stencil-arrows/triad-arrow",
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
    "id": "stencil-arrows/two-way-arrow-horizontal",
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
    "id": "stencil-arrows/two-way-arrow-vertical",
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
    "id": "stencil-arrows/u-turn-arrow",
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
    "id": "stencil-arrows/u-turn-down-arrow",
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
    "id": "stencil-arrows/u-turn-left-arrow",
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
    "id": "stencil-arrows/u-turn-right-arrow",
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
    "id": "stencil-arrows/u-turn-up-arrow",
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
  },
  {
    "id": "networks/biometric-reader",
    "label": "Biometric Reader",
    "category": "Jaringan",
    "width": 58,
    "height": 100,
    "background": "",
    "foreground": "M 17 10 L 17 10 A 14 14 0 0 1 31 24 L 31 24 A 14 14 0 0 1 17 38 L 17 38 A 14 14 0 0 1 3 24 L 3 24 A 14 14 0 0 1 17 10 Z M 7 24 A 10 10 0 1 0 27 24 A 10 10 0 1 0 7 24 Z M 0 0 L 0 0 L 0 0 L 0 0 Z M 17 0 L 17 10 M 0 75 A 25 30 0 0 0 23 100 L 48 100 A 20 20 0 0 0 58 85 L 58 40 A 5 5 0 1 0 48 40 L 48 55 L 46 55 L 46 40 A 5 5 0 1 0 36 40 L 36 55 L 34 55 L 34 40 A 5 5 0 1 0 24 40 L 24 55 L 22 55 L 22 25 A 5 5 0 1 0 12 25 L 12 75 L 10 75 L 10 55 A 5 5 0 1 0 0 55 L 0 75 Z",
    "connections": [
      {
        "name": "N1",
        "x": 0.29,
        "y": 0
      },
      {
        "name": "N2",
        "x": 0.5,
        "y": 0.1
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "NE",
        "x": 0.98,
        "y": 0.37
      },
      {
        "name": "NW",
        "x": 0.08,
        "y": 0.1
      },
      {
        "name": "SE",
        "x": 0.94,
        "y": 0.94
      },
      {
        "name": "SW",
        "x": 0.17,
        "y": 0.94
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.54
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      }
    ]
  },
  {
    "id": "networks/business-center",
    "label": "Business Center",
    "category": "Jaringan",
    "width": 87,
    "height": 100,
    "background": "",
    "foreground": "M 0 100 L 0 26 L 7 26 L 7 20 L 12 20 L 12 14 L 16 14 L 19 0 L 22 14 L 26 14 L 26 20 L 31 20 L 31 26 L 38 26 L 38 100 Z M 49 100 L 49 64 L 61 64 L 61 41 L 87 41 L 87 100 Z M 77 45 L 83 45 L 83 49 L 77 49 Z M 77 52.5 L 83 52.5 L 83 56.5 L 77 56.5 Z M 77 60 L 83 60 L 83 64 L 77 64 Z M 77 67.5 L 83 67.5 L 83 71.5 L 77 71.5 Z M 77 75 L 83 75 L 83 79 L 77 79 Z M 77 82.5 L 83 82.5 L 83 86.5 L 77 86.5 Z M 77 90 L 83 90 L 83 94 L 77 94 Z M 65 45 L 71 45 L 71 49 L 65 49 Z M 65 52.5 L 71 52.5 L 71 56.5 L 65 56.5 Z M 65 60 L 71 60 L 71 64 L 65 64 Z M 65 67.5 L 71 67.5 L 71 71.5 L 65 71.5 Z M 65 75 L 71 75 L 71 79 L 65 79 Z M 65 82.5 L 71 82.5 L 71 86.5 L 65 86.5 Z M 65 90 L 71 90 L 71 94 L 65 94 Z M 53 67.5 L 59 67.5 L 59 71.5 L 53 71.5 Z M 53 75 L 59 75 L 59 79 L 53 79 Z M 53 82.5 L 59 82.5 L 59 86.5 L 53 86.5 Z M 53 90 L 59 90 L 59 94 L 53 94 Z M 28 30 L 34 30 L 34 34 L 28 34 Z M 28 37.5 L 34 37.5 L 34 41.5 L 28 41.5 Z M 28 45 L 34 45 L 34 49 L 28 49 Z M 28 52.5 L 34 52.5 L 34 56.5 L 28 56.5 Z M 28 60 L 34 60 L 34 64 L 28 64 Z M 28 67.5 L 34 67.5 L 34 71.5 L 28 71.5 Z M 28 75 L 34 75 L 34 79 L 28 79 Z M 28 82.5 L 34 82.5 L 34 86.5 L 28 86.5 Z M 16 30 L 22 30 L 22 34 L 16 34 Z M 16 37.5 L 22 37.5 L 22 41.5 L 16 41.5 Z M 16 45 L 22 45 L 22 49 L 16 49 Z M 16 52.5 L 22 52.5 L 22 56.5 L 16 56.5 Z M 16 60 L 22 60 L 22 64 L 16 64 Z M 16 67.5 L 22 67.5 L 22 71.5 L 16 71.5 Z M 16 75 L 22 75 L 22 79 L 16 79 Z M 16 82.5 L 22 82.5 L 22 86.5 L 16 86.5 Z M 4 30 L 10 30 L 10 34 L 4 34 Z M 4 37.5 L 10 37.5 L 10 41.5 L 4 41.5 Z M 4 45 L 10 45 L 10 49 L 4 49 Z M 4 52.5 L 10 52.5 L 10 56.5 L 4 56.5 Z M 4 60 L 10 60 L 10 64 L 4 64 Z M 4 67.5 L 10 67.5 L 10 71.5 L 4 71.5 Z M 4 75 L 10 75 L 10 79 L 4 79 Z M 4 82.5 L 10 82.5 L 10 86.5 L 4 86.5 Z M 16 90 L 22 90 L 22 99 L 16 99 Z M 4 90 L 10 90 L 10 94 L 4 94 Z M 28 90 L 34 90 L 34 94 L 28 94 Z M 0 0 L 0 0 L 0 0 L 0 0 Z M 70 41 L 74 37 L 78 41 M 72 33 A 4 4 0 0 0 78 37 Z",
    "connections": [
      {
        "name": "N1",
        "x": 0.22,
        "y": 0
      },
      {
        "name": "N2",
        "x": 0.44,
        "y": 0.26
      },
      {
        "name": "NE",
        "x": 0.83,
        "y": 0.33
      },
      {
        "name": "NW",
        "x": 0,
        "y": 0.26
      },
      {
        "name": "S",
        "x": 0.44,
        "y": 1
      },
      {
        "name": "SE",
        "x": 1,
        "y": 1
      },
      {
        "name": "SW",
        "x": 0,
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
    "id": "networks/cloud",
    "label": "Cloud",
    "category": "Jaringan",
    "width": 92.1,
    "height": 48.51,
    "background": "",
    "foreground": "M 80.28 48.51 A 10 10 0 1 0 77.28 23.51 A 22 22 0 0 0 35.28 14.51 A 12 12 0 0 0 14.28 21.51 A 13 13 0 0 0 13.28 48.51 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.08
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "W",
        "x": 0.06,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.91,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.26,
        "y": 0.22
      },
      {
        "name": "SW",
        "x": 0.14,
        "y": 1
      },
      {
        "name": "NE",
        "x": 0.7,
        "y": 0.07
      },
      {
        "name": "SE",
        "x": 0.88,
        "y": 1
      }
    ]
  },
  {
    "id": "networks/community",
    "label": "Community",
    "category": "Jaringan",
    "width": 82,
    "height": 85,
    "background": "",
    "foreground": "M 0 85 L 0 10 L 19 0 L 38 10 L 38 85 Z M 44 85 L 44 10 L 63 0 L 82 10 L 82 85 Z M 28 15 L 34 15 L 34 19 L 28 19 Z M 28 22.5 L 34 22.5 L 34 26.5 L 28 26.5 Z M 28 30 L 34 30 L 34 34 L 28 34 Z M 28 37.5 L 34 37.5 L 34 41.5 L 28 41.5 Z M 28 45 L 34 45 L 34 49 L 28 49 Z M 28 52.5 L 34 52.5 L 34 56.5 L 28 56.5 Z M 28 60 L 34 60 L 34 64 L 28 64 Z M 28 67.5 L 34 67.5 L 34 71.5 L 28 71.5 Z M 16 15 L 22 15 L 22 19 L 16 19 Z M 16 22.5 L 22 22.5 L 22 26.5 L 16 26.5 Z M 16 30 L 22 30 L 22 34 L 16 34 Z M 16 37.5 L 22 37.5 L 22 41.5 L 16 41.5 Z M 16 45 L 22 45 L 22 49 L 16 49 Z M 16 52.5 L 22 52.5 L 22 56.5 L 16 56.5 Z M 16 60 L 22 60 L 22 64 L 16 64 Z M 16 67.5 L 22 67.5 L 22 71.5 L 16 71.5 Z M 4 15 L 10 15 L 10 19 L 4 19 Z M 4 22.5 L 10 22.5 L 10 26.5 L 4 26.5 Z M 4 30 L 10 30 L 10 34 L 4 34 Z M 4 37.5 L 10 37.5 L 10 41.5 L 4 41.5 Z M 4 45 L 10 45 L 10 49 L 4 49 Z M 4 52.5 L 10 52.5 L 10 56.5 L 4 56.5 Z M 4 60 L 10 60 L 10 64 L 4 64 Z M 4 67.5 L 10 67.5 L 10 71.5 L 4 71.5 Z M 16 75 L 22 75 L 22 84 L 16 84 Z M 4 75 L 10 75 L 10 79 L 4 79 Z M 28 75 L 34 75 L 34 79 L 28 79 Z M 72 15 L 78 15 L 78 19 L 72 19 Z M 72 22.5 L 78 22.5 L 78 26.5 L 72 26.5 Z M 72 30 L 78 30 L 78 34 L 72 34 Z M 72 37.5 L 78 37.5 L 78 41.5 L 72 41.5 Z M 72 45 L 78 45 L 78 49 L 72 49 Z M 72 52.5 L 78 52.5 L 78 56.5 L 72 56.5 Z M 72 60 L 78 60 L 78 64 L 72 64 Z M 72 67.5 L 78 67.5 L 78 71.5 L 72 71.5 Z M 60 15 L 66 15 L 66 19 L 60 19 Z M 60 22.5 L 66 22.5 L 66 26.5 L 60 26.5 Z M 60 30 L 66 30 L 66 34 L 60 34 Z M 60 37.5 L 66 37.5 L 66 41.5 L 60 41.5 Z M 60 45 L 66 45 L 66 49 L 60 49 Z M 60 52.5 L 66 52.5 L 66 56.5 L 60 56.5 Z M 60 60 L 66 60 L 66 64 L 60 64 Z M 60 67.5 L 66 67.5 L 66 71.5 L 60 71.5 Z M 48 15 L 54 15 L 54 19 L 48 19 Z M 48 22.5 L 54 22.5 L 54 26.5 L 48 26.5 Z M 48 30 L 54 30 L 54 34 L 48 34 Z M 48 37.5 L 54 37.5 L 54 41.5 L 48 41.5 Z M 48 45 L 54 45 L 54 49 L 48 49 Z M 48 52.5 L 54 52.5 L 54 56.5 L 48 56.5 Z M 48 60 L 54 60 L 54 64 L 48 64 Z M 48 67.5 L 54 67.5 L 54 71.5 L 48 71.5 Z M 60 75 L 66 75 L 66 84 L 60 84 Z M 48 75 L 54 75 L 54 79 L 48 79 Z M 72 75 L 78 75 L 78 79 L 72 79 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.12
      },
      {
        "name": "N1",
        "x": 0.23,
        "y": 0
      },
      {
        "name": "N2",
        "x": 0.77,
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
        "y": 0.12
      },
      {
        "name": "SW",
        "x": 0,
        "y": 1
      },
      {
        "name": "NE",
        "x": 1,
        "y": 0.12
      },
      {
        "name": "SE",
        "x": 1,
        "y": 1
      }
    ]
  },
  {
    "id": "networks/comm-link",
    "label": "Comm Link",
    "category": "Jaringan",
    "width": 30,
    "height": 100,
    "background": "",
    "foreground": "M 15 100 L 0 42 L 20 47 L 15 0 L 30 58 L 10 53 Z",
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
        "y": 0.42
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.58
      }
    ]
  },
  {
    "id": "networks/copier",
    "label": "Copier",
    "category": "Jaringan",
    "width": 100,
    "height": 100,
    "background": "",
    "foreground": "M 20 94 A 4 4 0 0 1 16 90 L 16 46.5 L 0 36 L 0 33 L 16 42 L 16 30 L 5 23 L 5 20 L 16 26 L 16 18 L 33 18 L 37 20.5 L 45 20.5 L 45 6 L 65 0 L 65 11 L 84 4 L 84 2 L 97 2 L 97 5 L 100 8 L 100 90 A 4 4 0 0 1 96 94 Z M 89 97 A 3 3 0 1 0 95 97 A 3 3 0 1 0 89 97 Z M 19 97 A 3 3 0 1 0 25 97 A 3 3 0 1 0 19 97 Z M 45 94 L 45 20.5 M 45 25 L 37 20.5 M 45 25 L 82 25 M 45 54 L 100 54 M 45 64 L 100 64 M 63 54 L 63 64 M 45 74 L 100 74 M 45 84 L 100 84 M 82 29 L 82 17 L 100 17 M 45 29 L 100 29 M 16 25 L 16 50 M 53 15 L 77 15 L 77 22 L 53 22 Z M 66 87 L 76 87 L 76 90 L 66 90 Z M 66 77 L 76 77 L 76 80 L 66 80 Z M 66 67 L 76 67 L 76 70 L 66 70 Z M 66 57 L 76 57 L 76 60 L 66 60 Z M 55 17 L 67 17 L 67 20 L 55 20 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.04
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.94
      },
      {
        "name": "W",
        "x": 0.16,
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
        "y": 0.33
      },
      {
        "name": "SW",
        "x": 0.17,
        "y": 0.93
      },
      {
        "name": "NE",
        "x": 0.97,
        "y": 0.02
      },
      {
        "name": "SE",
        "x": 0.99,
        "y": 0.93
      }
    ]
  },
  {
    "id": "networks/desktop-pc",
    "label": "Desktop PC",
    "category": "Jaringan",
    "width": 30,
    "height": 60,
    "background": "",
    "foreground": "M 6.67 0 L 23.33 0 A 6.67 6.67 0 0 1 30 6.67 L 30 53.33 A 6.67 6.67 0 0 1 23.33 60 L 6.67 60 A 6.67 6.67 0 0 1 0 53.33 L 0 6.67 A 6.67 6.67 0 0 1 6.67 0 Z M 0 10 L 30 10 M 0 30 L 30 30 M 3 35 A 2 2 0 1 0 7 35 A 2 2 0 1 0 3 35 Z",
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
        "y": 0.02
      },
      {
        "name": "SW",
        "x": 0.02,
        "y": 0.98
      },
      {
        "name": "NE",
        "x": 0.98,
        "y": 0.02
      },
      {
        "name": "SE",
        "x": 0.98,
        "y": 0.98
      }
    ]
  },
  {
    "id": "networks/dvr",
    "label": "DVR",
    "category": "Jaringan",
    "width": 90,
    "height": 30,
    "background": "",
    "foreground": "M 4 13 L 25 0 L 65 0 L 86 13 Z M 7.5 15 L 82.5 15 A 7.5 7.5 0 0 1 90 22.5 L 90 22.5 A 7.5 7.5 0 0 1 82.5 30 L 7.5 30 A 7.5 7.5 0 0 1 0 22.5 L 0 22.5 A 7.5 7.5 0 0 1 7.5 15 Z M 66 22.5 A 4 4 0 1 0 74 22.5 A 4 4 0 1 0 66 22.5 Z M 4 18 L 8 18 L 8 20 L 4 20 Z M 11 18 L 15 18 L 15 20 L 11 20 Z M 18 18 L 22 18 L 22 20 L 18 20 Z M 25 18 L 29 18 L 29 20 L 25 20 Z M 32 18 L 36 18 L 36 20 L 32 20 Z M 39 18 L 43 18 L 43 20 L 39 20 Z M 46 18 L 50 18 L 50 20 L 46 20 Z M 53 18 L 57 18 L 57 20 L 53 20 Z M 4.12 23 L 8.120000000000001 23 L 8.120000000000001 25 L 4.12 25 Z M 11 23 L 15 23 L 15 25 L 11 25 Z M 18 23 L 22 23 L 22 25 L 18 25 Z M 25 23 L 29 23 L 29 25 L 25 25 Z M 32 23 L 36 23 L 36 25 L 32 25 Z M 39 23 L 43 23 L 43 25 L 39 25 Z M 46 23 L 50 23 L 50 25 L 46 25 Z M 53 23 L 57 23 L 57 25 L 53 25 Z",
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
        "x": 0.05,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.95,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.28,
        "y": 0
      },
      {
        "name": "SW",
        "x": 0.02,
        "y": 0.98
      },
      {
        "name": "NE",
        "x": 0.72,
        "y": 0
      },
      {
        "name": "SE",
        "x": 0.98,
        "y": 0.98
      }
    ]
  },
  {
    "id": "networks/external-storage",
    "label": "External Storage",
    "category": "Jaringan",
    "width": 87,
    "height": 100,
    "background": "",
    "foreground": "M 8.33 20 L 51.67 20 A 8.33 8.33 0 0 1 60 28.33 L 60 91.67 A 8.33 8.33 0 0 1 51.67 100 L 8.33 100 A 8.33 8.33 0 0 1 0 91.67 L 0 28.33 A 8.33 8.33 0 0 1 8.33 20 Z M 78 54 L 86 54 L 86 61 L 78 61 Z M 80 55 L 81 55 L 81 58 L 80 58 Z M 83 55 L 84 55 L 84 58 L 83 58 Z M 37 92 L 53 92 A 2 2 0 0 1 55 94 L 55 94 A 2 2 0 0 1 53 96 L 37 96 A 2 2 0 0 1 35 94 L 35 94 A 2 2 0 0 1 37 92 Z M 0 0 L 0 0 L 0 0 L 0 0 Z M 35 19 L 35 14 L 34 14 L 33 11 L 32 11 L 32 6 A 2 2 0 0 1 34 4 L 78 4 A 2 2 0 0 1 80 6 L 80 44 L 79 44 L 78 46 L 77 46 L 77 53 L 87 53 L 87 46 L 86 46 L 85 44 L 84 44 L 84 6 A 6 6 0 0 0 78 0 L 34 0 A 6 6 0 0 0 28 6 L 28 11 L 27 11 L 26 14 L 25 14 L 25 19 Z",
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
        "y": 0.25
      },
      {
        "name": "SW",
        "x": 0.02,
        "y": 0.98
      },
      {
        "name": "NE",
        "x": 0.95,
        "y": 0.02
      }
    ]
  },
  {
    "id": "networks/firewall",
    "label": "Firewall",
    "category": "Jaringan",
    "width": 100,
    "height": 100,
    "background": "",
    "foreground": "M 0 0 L 10.5 0 L 10.5 8 L 0 8 Z M 13.3 0 L 36.3 0 L 36.3 8 L 13.3 8 Z M 38.5 0 L 61.5 0 L 61.5 8 L 38.5 8 Z M 64.3 0 L 87.3 0 L 87.3 8 L 64.3 8 Z M 89.5 0 L 100 0 L 100 8 L 89.5 8 Z M 0 10.25 L 23 10.25 L 23 18.25 L 0 18.25 Z M 25.7 10.25 L 48.7 10.25 L 48.7 18.25 L 25.7 18.25 Z M 51.4 10.25 L 74.4 10.25 L 74.4 18.25 L 51.4 18.25 Z M 77 10.25 L 100 10.25 L 100 18.25 L 77 18.25 Z M 0 20.5 L 10.5 20.5 L 10.5 28.5 L 0 28.5 Z M 13.3 20.5 L 36.3 20.5 L 36.3 28.5 L 13.3 28.5 Z M 38.5 20.5 L 61.5 20.5 L 61.5 28.5 L 38.5 28.5 Z M 64.3 20.5 L 87.3 20.5 L 87.3 28.5 L 64.3 28.5 Z M 89.5 20.5 L 100 20.5 L 100 28.5 L 89.5 28.5 Z M 0 30.75 L 23 30.75 L 23 38.75 L 0 38.75 Z M 25.7 30.75 L 48.7 30.75 L 48.7 38.75 L 25.7 38.75 Z M 51.4 30.75 L 74.4 30.75 L 74.4 38.75 L 51.4 38.75 Z M 77 30.75 L 100 30.75 L 100 38.75 L 77 38.75 Z M 0 41 L 10.5 41 L 10.5 49 L 0 49 Z M 13.3 41 L 36.3 41 L 36.3 49 L 13.3 49 Z M 39 41 L 62 41 L 62 49 L 39 49 Z M 64.3 41 L 87.3 41 L 87.3 49 L 64.3 49 Z M 89.5 41 L 100 41 L 100 49 L 89.5 49 Z M 0 51.5 L 23 51.5 L 23 59.5 L 0 59.5 Z M 25.7 51.5 L 48.7 51.5 L 48.7 59.5 L 25.7 59.5 Z M 51.4 51.5 L 74.4 51.5 L 74.4 59.5 L 51.4 59.5 Z M 77 51.5 L 100 51.5 L 100 59.5 L 77 59.5 Z M 0 61.75 L 10.5 61.75 L 10.5 69.75 L 0 69.75 Z M 13.3 61.75 L 36.3 61.75 L 36.3 69.75 L 13.3 69.75 Z M 39 61.75 L 62 61.75 L 62 69.75 L 39 69.75 Z M 64.3 61.75 L 87.3 61.75 L 87.3 69.75 L 64.3 69.75 Z M 89.5 61.75 L 100 61.75 L 100 69.75 L 89.5 69.75 Z M 0 72 L 23 72 L 23 80 L 0 80 Z M 25.7 72 L 48.7 72 L 48.7 80 L 25.7 80 Z M 51.4 72 L 74.4 72 L 74.4 80 L 51.4 80 Z M 77 72 L 100 72 L 100 80 L 77 80 Z M 0 82 L 10.5 82 L 10.5 90 L 0 90 Z M 13.3 82 L 36.3 82 L 36.3 90 L 13.3 90 Z M 38.5 82 L 61.5 82 L 61.5 90 L 38.5 90 Z M 64.3 82 L 87.3 82 L 87.3 90 L 64.3 90 Z M 89.5 82 L 100 82 L 100 90 L 89.5 90 Z M 0 92 L 23 92 L 23 100 L 0 100 Z M 25.7 92 L 48.7 92 L 48.7 100 L 25.7 100 Z M 51.4 92 L 74.4 92 L 74.4 100 L 51.4 100 Z M 77 92 L 100 92 L 100 100 L 77 100 Z M 43.4 81.6 A 30 30 0 0 1 47.9 69.4 A 30 30 0 0 0 49.9 65.7 A 5 5 0 0 0 50.4 61.7 A 6 6 0 0 1 52.2 66.2 A 20 20 0 0 0 53.4 76.2 A 15 15 0 0 0 58.9 82.1 A 25 25 0 0 0 72.1 74.4 A 15 15 0 0 0 75.1 60.2 A 65 65 0 0 0 68.3 46.3 A 15 15 0 0 1 65.7 38.2 A 5 5 0 0 1 68 35.2 A 7 7 0 0 0 63.4 36.8 A 15 15 0 0 0 59 46.7 A 15 15 0 0 1 58.6 37.8 A 17 17 0 0 0 57.3 26.1 A 25 25 0 0 0 52.9 21 A 15 15 0 0 1 49.4 17 A 15 15 0 0 0 49.9 22.7 A 12 12 0 0 1 48.7 31.4 A 50 50 0 0 1 45.4 36.2 A 20 20 0 0 0 42.2 44.6 A 30 30 0 0 0 39.2 34.7 A 20 20 0 0 0 32.8 27.2 A 20 20 0 0 1 34.2 36.4 A 35 35 0 0 1 32.2 44.2 A 50 50 0 0 0 27.6 59.8 A 20 20 0 0 0 32.4 74.5 A 22 22 0 0 0 43.4 81.6 Z",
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
    "id": "networks/gamepad",
    "label": "Gamepad",
    "category": "Jaringan",
    "width": 100.2,
    "height": 71.13,
    "background": "",
    "foreground": "M 23 2.82 A 12 12 0 0 1 35.5 2.16 L 43.34 5.16 A 20 20 0 0 0 57.34 5.36 L 64.5 2.16 A 13 13 0 0 1 77.34 2.49 A 30 30 0 0 1 89.17 14.99 A 80 80 0 0 1 97.67 35.16 A 60 60 0 0 1 100 52.99 A 30 30 0 0 1 97.34 66.66 A 8 8 0 0 1 87.34 69.49 A 40 40 0 0 1 77.5 63.56 A 0 0 0 1 0 64 53.82 A 30 30 0 0 0 50 49.96 A 30 30 0 0 0 35.34 53.86 A 50 50 0 0 0 26.84 60.66 A 50 50 0 0 1 17.37 68.46 A 20 20 0 0 1 8.17 70.36 A 8 10 0 0 1 1.17 61.16 A 50 50 0 0 1 1.5 41.66 A 80 80 0 0 1 8.67 19.82 A 35 35 0 0 1 23 2.82 Z M 29.17 12.56 A 14 14 0 0 0 15.37 26.66 A 14 14 0 0 0 29.17 39.96 A 14 14 0 0 0 42.87 26.66 A 14 14 0 0 0 29.17 12.56 Z M 29.17 18.96 A 7.5 7.5 0 0 1 36.67 26.66 A 7.5 7.5 0 0 1 29.17 33.96 A 7.5 7.5 0 0 1 21.57 26.66 A 7.5 7.5 0 0 1 29.17 18.96 Z M 71.37 20.46 A 3 3 0 0 0 74.47 23.46 A 3 3 0 0 0 77.67 20.46 A 3 3 0 0 0 74.47 17.16 A 3 3 0 0 0 71.37 20.46 Z M 65.07 26.46 A 3 3 0 0 0 62.07 29.46 A 3 3 0 0 0 65.07 32.66 A 3 3 0 0 0 68.47 29.46 A 3 3 0 0 0 65.07 26.46 Z M 74.47 35.26 A 3 3 0 0 0 71.57 38.46 A 3 3 0 0 0 74.47 41.46 A 3 3 0 0 0 77.47 38.46 A 3 3 0 0 0 74.47 35.26 Z M 83.57 26.16 A 3 3 0 0 0 80.47 29.46 A 3 3 0 0 0 83.57 32.56 A 3 3 0 0 0 86.67 29.46 A 3 3 0 0 0 83.57 26.16 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.09
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.7
      },
      {
        "name": "W",
        "x": 0.03,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.98,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.29,
        "y": 0.01
      },
      {
        "name": "NE",
        "x": 0.71,
        "y": 0.01
      },
      {
        "name": "SW",
        "x": 0.07,
        "y": 0.99
      },
      {
        "name": "SE",
        "x": 0.91,
        "y": 0.99
      }
    ]
  },
  {
    "id": "networks/hub",
    "label": "Hub",
    "category": "Jaringan",
    "width": 100,
    "height": 29,
    "background": "",
    "foreground": "M 12.5 0 L 87.5 0 A 12.5 12.5 0 0 1 100 12.5 L 100 12.5 A 12.5 12.5 0 0 1 87.5 25 L 12.5 25 A 12.5 12.5 0 0 1 0 12.5 L 0 12.5 A 12.5 12.5 0 0 1 12.5 0 Z M 10 25 L 90 25 L 90 29 L 10 29 Z M 3 7 L 9 7 L 9 10 L 7 10 L 7 11 L 5 11 L 5 10 L 3 10 Z M 80 12.5 A 8 8 0 1 0 96 12.5 A 8 8 0 1 0 80 12.5 Z M 73 5 A 2 2 0 1 0 77 5 A 2 2 0 1 0 73 5 Z M 73 20 A 2 2 0 1 0 77 20 A 2 2 0 1 0 73 20 Z M 73 12.5 A 2 2 0 1 0 77 12.5 A 2 2 0 1 0 73 12.5 Z M 11.5 7 L 17.5 7 L 17.5 10 L 15.5 10 L 15.5 11 L 13.5 11 L 13.5 10 L 11.5 10 Z M 20 7 L 26 7 L 26 10 L 24 10 L 24 11 L 22 11 L 22 10 L 20 10 Z M 28.5 7 L 34.5 7 L 34.5 10 L 32.5 10 L 32.5 11 L 30.5 11 L 30.5 10 L 28.5 10 Z M 37 7 L 43 7 L 43 10 L 41 10 L 41 11 L 39 11 L 39 10 L 37 10 Z M 45.5 7 L 51.5 7 L 51.5 10 L 49.5 10 L 49.5 11 L 47.5 11 L 47.5 10 L 45.5 10 Z M 54 7 L 60 7 L 60 10 L 58 10 L 58 11 L 56 11 L 56 10 L 54 10 Z M 62.5 7 L 68.5 7 L 68.5 10 L 66.5 10 L 66.5 11 L 64.5 11 L 64.5 10 L 62.5 10 Z M 63.5 17 A 2 2 0 1 0 67.5 17 A 2 2 0 1 0 63.5 17 Z M 55 17 A 2 2 0 1 0 59 17 A 2 2 0 1 0 55 17 Z M 46.5 17 A 2 2 0 1 0 50.5 17 A 2 2 0 1 0 46.5 17 Z M 38 17 A 2 2 0 1 0 42 17 A 2 2 0 1 0 38 17 Z M 29.5 17 A 2 2 0 1 0 33.5 17 A 2 2 0 1 0 29.5 17 Z M 21 17 A 2 2 0 1 0 25 17 A 2 2 0 1 0 21 17 Z M 12.5 17 A 2 2 0 1 0 16.5 17 A 2 2 0 1 0 12.5 17 Z M 4 17 A 2 2 0 1 0 8 17 A 2 2 0 1 0 4 17 Z M 0 0 L 0 0 L 0 0 L 0 0 Z M 83 12.5 L 92 12.5 M 90 10.5 L 92 12.5 L 90 14.5",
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
        "x": 0.05,
        "y": 0.05
      },
      {
        "name": "SW",
        "x": 0.1,
        "y": 1
      },
      {
        "name": "NE",
        "x": 0.95,
        "y": 0.05
      },
      {
        "name": "SE",
        "x": 0.9,
        "y": 1
      }
    ]
  },
  {
    "id": "networks/laptop",
    "label": "Laptop",
    "category": "Jaringan",
    "width": 101.5,
    "height": 57.75,
    "background": "",
    "foreground": "M 14.16 39.45 L 87.1 39.45 L 101.5 57.75 L 0 57.75 Z M 16.75 0 L 84.25 0 L 86.25 39 L 14.75 39 Z M 17.25 44 L 85.25 44 M 12.75 49 L 89.75 49 M 32.25 53.5 L 67.25 53.5 M 20.05 3.5 L 81.05 3.5 L 82.75 35.5 L 18.25 35.5 Z",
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
        "x": 0.15,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.85,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.16,
        "y": 0
      },
      {
        "name": "SW",
        "x": 0,
        "y": 1
      },
      {
        "name": "NE",
        "x": 0.83,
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
    "id": "networks/load-balancer",
    "label": "Load Balancer",
    "category": "Jaringan",
    "width": 100,
    "height": 29,
    "background": "",
    "foreground": "M 12.5 0 L 87.5 0 A 12.5 12.5 0 0 1 100 12.5 L 100 12.5 A 12.5 12.5 0 0 1 87.5 25 L 12.5 25 A 12.5 12.5 0 0 1 0 12.5 L 0 12.5 A 12.5 12.5 0 0 1 12.5 0 Z M 10 25 L 90 25 L 90 29 L 10 29 Z M 3 7 L 9 7 L 9 10 L 7 10 L 7 11 L 5 11 L 5 10 L 3 10 Z M 80 12.5 A 8 8 0 1 0 96 12.5 A 8 8 0 1 0 80 12.5 Z M 73 20 A 2 2 0 1 0 77 20 A 2 2 0 1 0 73 20 Z M 73 12.5 A 2 2 0 1 0 77 12.5 A 2 2 0 1 0 73 12.5 Z M 11.5 7 L 17.5 7 L 17.5 10 L 15.5 10 L 15.5 11 L 13.5 11 L 13.5 10 L 11.5 10 Z M 20 7 L 26 7 L 26 10 L 24 10 L 24 11 L 22 11 L 22 10 L 20 10 Z M 28.5 7 L 34.5 7 L 34.5 10 L 32.5 10 L 32.5 11 L 30.5 11 L 30.5 10 L 28.5 10 Z M 37 7 L 43 7 L 43 10 L 41 10 L 41 11 L 39 11 L 39 10 L 37 10 Z M 45.5 7 L 51.5 7 L 51.5 10 L 49.5 10 L 49.5 11 L 47.5 11 L 47.5 10 L 45.5 10 Z M 54 7 L 60 7 L 60 10 L 58 10 L 58 11 L 56 11 L 56 10 L 54 10 Z M 62.5 7 L 68.5 7 L 68.5 10 L 66.5 10 L 66.5 11 L 64.5 11 L 64.5 10 L 62.5 10 Z M 88 7 L 88 18 M 86 9 L 88 7 L 90 9 M 88 15 L 83 10 M 88 15 L 93 10 M 83 12.5 L 83 10 L 85.5 10 M 90.5 10 L 93 10 L 93 12.5",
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
        "x": 0.05,
        "y": 0.05
      },
      {
        "name": "SW",
        "x": 0.1,
        "y": 1
      },
      {
        "name": "NE",
        "x": 0.95,
        "y": 0.05
      },
      {
        "name": "SE",
        "x": 0.9,
        "y": 1
      }
    ]
  },
  {
    "id": "networks/mail-server",
    "label": "Mail Server",
    "category": "Jaringan",
    "width": 103,
    "height": 107,
    "background": "",
    "foreground": "M 7.5 85 L 82.5 85 A 7.5 7.5 0 0 1 90 92.5 L 90 92.5 A 7.5 7.5 0 0 1 82.5 100 L 7.5 100 A 7.5 7.5 0 0 1 0 92.5 L 0 92.5 A 7.5 7.5 0 0 1 7.5 85 Z M 7.5 67.5 L 82.5 67.5 A 7.5 7.5 0 0 1 90 75 L 90 75 A 7.5 7.5 0 0 1 82.5 82.5 L 7.5 82.5 A 7.5 7.5 0 0 1 0 75 L 0 75 A 7.5 7.5 0 0 1 7.5 67.5 Z M 7.5 50 L 82.5 50 A 7.5 7.5 0 0 1 90 57.5 L 90 57.5 A 7.5 7.5 0 0 1 82.5 65 L 7.5 65 A 7.5 7.5 0 0 1 0 57.5 L 0 57.5 A 7.5 7.5 0 0 1 7.5 50 Z M 7.5 32.5 L 82.5 32.5 A 7.5 7.5 0 0 1 90 40 L 90 40 A 7.5 7.5 0 0 1 82.5 47.5 L 7.5 47.5 A 7.5 7.5 0 0 1 0 40 L 0 40 A 7.5 7.5 0 0 1 7.5 32.5 Z M 7.5 15 L 82.5 15 A 7.5 7.5 0 0 1 90 22.5 L 90 22.5 A 7.5 7.5 0 0 1 82.5 30 L 7.5 30 A 7.5 7.5 0 0 1 0 22.5 L 0 22.5 A 7.5 7.5 0 0 1 7.5 15 Z M 4 13 L 25 0 L 65 0 L 86 13 Z M 78 92.5 A 4 4 0 1 0 86 92.5 A 4 4 0 1 0 78 92.5 Z M 77.67 75 A 4 4 0 1 0 85.67 75 A 4 4 0 1 0 77.67 75 Z M 78 57.5 A 4 4 0 1 0 86 57.5 A 4 4 0 1 0 78 57.5 Z M 78 40 A 4 4 0 1 0 86 40 A 4 4 0 1 0 78 40 Z M 78 22.5 A 4 4 0 1 0 86 22.5 A 4 4 0 1 0 78 22.5 Z M 5 98 L 10 87 L 15 87 L 10 98 Z M 15 98 L 20 87 L 25 87 L 20 98 Z M 25 98 L 30 87 L 35 87 L 30 98 Z M 35 98 L 40 87 L 45 87 L 40 98 Z M 45 98 L 50 87 L 55 87 L 50 98 Z M 55 98 L 60 87 L 65 87 L 60 98 Z M 5 80.5 L 10 69.5 L 15 69.5 L 10 80.5 Z M 15 80.5 L 20 69.5 L 25 69.5 L 20 80.5 Z M 25 80.5 L 30 69.5 L 35 69.5 L 30 80.5 Z M 35 80.5 L 40 69.5 L 45 69.5 L 40 80.5 Z M 45 80.5 L 50 69.5 L 55 69.5 L 50 80.5 Z M 55 80.5 L 60 69.5 L 65 69.5 L 60 80.5 Z M 5 63 L 10 52 L 15 52 L 10 63 Z M 15 63 L 20 52 L 25 52 L 20 63 Z M 25 63 L 29.5 52 L 34.5 52 L 29.5 63 Z M 35 63 L 40 52 L 45 52 L 40 63 Z M 45 63 L 50 52 L 55 52 L 50 63 Z M 55 63 L 60 52 L 65 52 L 60 63 Z M 5 45.5 L 10 34.5 L 15 34.5 L 10 45.5 Z M 15 45.5 L 20 34.5 L 25 34.5 L 20 45.5 Z M 25 45.5 L 30 34.5 L 35 34.5 L 30 45.5 Z M 35 45.5 L 40 34.5 L 45 34.5 L 40 45.5 Z M 45 45.5 L 50 34.5 L 55 34.5 L 50 45.5 Z M 55 45.5 L 60 34.5 L 65 34.5 L 60 45.5 Z M 5 28 L 10 17 L 15 17 L 10 28 Z M 15 28 L 20 17 L 25 17 L 20 28 Z M 25 28 L 30 17 L 35 17 L 30 28 Z M 35 28 L 40 17 L 45 17 L 40 28 Z M 45 28 L 50 17 L 55 17 L 50 28 Z M 55 28 L 60 17 L 65 17 L 60 28 Z M 0 0 L 0 0 L 0 0 L 0 0 Z M 67 89 A 18 18 0 1 0 103 89 A 18 18 0 1 0 67 89 Z M 73 81 L 97 81 L 85.4 87 Z M 73 83 L 85 89 L 97 83 L 97 97 L 73 97 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.94
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.88,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0,
        "y": 0.14
      },
      {
        "name": "SW",
        "x": 0,
        "y": 0.93
      },
      {
        "name": "NE",
        "x": 0.87,
        "y": 0.14
      },
      {
        "name": "SE",
        "x": 0.95,
        "y": 0.95
      }
    ]
  },
  {
    "id": "networks/mainframe",
    "label": "Mainframe",
    "category": "Jaringan",
    "width": 80,
    "height": 100,
    "background": "",
    "foreground": "M 0 5 L 80 5 L 80 95 L 0 95 Z M 5 0 L 33 0 L 33 100 L 5 100 Z M 47 0 L 75 0 L 75 100 L 47 100 Z M 33 40 L 47 40 L 47 60 L 33 60 Z M 40 5 L 40 95 M 17 30 L 21 30 L 21 95 L 17 95 Z M 59 30 L 63 30 L 63 95 L 59 95 Z M 42 43 L 45 43 L 45 48 L 42 48 Z M 35 54 A 1.5 1.5 0 1 0 38 54 A 1.5 1.5 0 1 0 35 54 Z M 42 54 A 1.5 1.5 0 1 0 45 54 A 1.5 1.5 0 1 0 42 54 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.05
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.95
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
        "y": 0.05
      },
      {
        "name": "SW",
        "x": 0,
        "y": 0.95
      },
      {
        "name": "NE",
        "x": 1,
        "y": 0.05
      },
      {
        "name": "SE",
        "x": 1,
        "y": 0.95
      }
    ]
  },
  {
    "id": "networks/mobile",
    "label": "Mobile",
    "category": "Jaringan",
    "width": 51.4,
    "height": 100,
    "background": "",
    "foreground": "M 0 9.5 A 9.5 9.5 0 0 1 9.5 0 L 42 0 A 9.5 9.5 0 0 1 51.4 9.5 L 51.4 90.5 A 9.5 9.5 0 0 1 42 100 L 9.5 100 A 9.5 9.5 0 0 1 0 90.5 Z M 2 9 L 2 91 L 49.4 91.12 L 49.4 9 Z M 21.3 93.8 L 30 93.8 A 1.8 1.8 0 0 1 31.8 95.6 L 31.8 95.6 A 1.8 1.8 0 0 1 30 97.39999999999999 L 21.3 97.39999999999999 A 1.8 1.8 0 0 1 19.5 95.6 L 19.5 95.6 A 1.8 1.8 0 0 1 21.3 93.8 Z",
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
        "x": 0.05,
        "y": 0.03
      },
      {
        "name": "SW",
        "x": 0.05,
        "y": 0.97
      },
      {
        "name": "NE",
        "x": 0.95,
        "y": 0.03
      },
      {
        "name": "SE",
        "x": 0.95,
        "y": 0.97
      }
    ]
  },
  {
    "id": "networks/modem",
    "label": "Modem",
    "category": "Jaringan",
    "width": 100,
    "height": 29,
    "background": "",
    "foreground": "M 12.5 0 L 87.5 0 A 12.5 12.5 0 0 1 100 12.5 L 100 12.5 A 12.5 12.5 0 0 1 87.5 25 L 12.5 25 A 12.5 12.5 0 0 1 0 12.5 L 0 12.5 A 12.5 12.5 0 0 1 12.5 0 Z M 10 25 L 90 25 L 90 29 L 10 29 Z M 80 12.5 A 8 8 0 1 0 96 12.5 A 8 8 0 1 0 80 12.5 Z M 8 10 A 2 2 0 1 0 12 10 A 2 2 0 1 0 8 10 Z M 0 0 L 0 0 L 0 0 L 0 0 Z M 88 7 L 88 18 M 86 9 L 88 7 L 90 9 M 18 10 A 2 2 0 1 0 22 10 A 2 2 0 1 0 18 10 Z M 28 10 A 2 2 0 1 0 32 10 A 2 2 0 1 0 28 10 Z M 38 10 A 2 2 0 1 0 42 10 A 2 2 0 1 0 38 10 Z M 0 0 L 0 0 L 0 0 L 0 0 Z M 86 16 L 88 18 L 90 16"
  },
  {
    "id": "networks/monitor",
    "label": "Monitor",
    "category": "Jaringan",
    "width": 80,
    "height": 63.5,
    "background": "",
    "foreground": "M 0 0 L 80 0 L 80 45 L 0 45 Z M 24.5 56.7 L 55.4 56.7 L 61.5 63.5 L 18.5 63.5 Z M 30 45 L 50 45 L 50 60 L 30 60 Z M 3 3 L 76 3 L 76 42 L 3 42 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S1",
        "x": 0.23,
        "y": 1
      },
      {
        "name": "S2",
        "x": 0.77,
        "y": 1
      },
      {
        "name": "S3",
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
        "name": "SW",
        "x": 0,
        "y": 0.71
      },
      {
        "name": "NE",
        "x": 1,
        "y": 0
      },
      {
        "name": "SE",
        "x": 1,
        "y": 0.71
      }
    ]
  },
  {
    "id": "networks/nas-filer",
    "label": "NAS Filer",
    "category": "Jaringan",
    "width": 100,
    "height": 34,
    "background": "",
    "foreground": "M 0 16 L 100 16 L 100 34 L 0 34 Z M 4 13 L 25 0 L 75 0 L 96 13 Z M 4 34 L 4 16 L 9 16 L 9 18 L 17 20.5 L 21 20.5 L 21 16 L 23.5 16 L 23.5 20.5 L 39 20.5 L 39 16 L 41.5 16 L 41.5 20.5 L 57.5 20.5 L 57.5 16 L 60 16 L 60 20.5 L 76 20.5 L 76 16 L 78.5 16 L 78.5 20.5 L 82.5 20.5 L 90.5 18 L 90.5 16 L 95.5 16 L 95.5 34 L 90.5 34 L 90.5 32 L 82.5 29.5 L 78.5 29.5 L 78.5 34 L 76 34 L 76 29.5 L 60 29.5 L 60 34 L 57.5 34 L 57.5 29.5 L 41.5 29.5 L 41.5 34 L 39 34 L 39 29.5 L 23.5 29.5 L 23.5 34 L 21 34 L 21 29.5 L 17 29.5 L 9 32 L 9 34 Z",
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
        "x": 0.25,
        "y": 0
      },
      {
        "name": "SW",
        "x": 0,
        "y": 1
      },
      {
        "name": "NE",
        "x": 0.75,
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
    "id": "networks/patch-panel",
    "label": "Patch Panel",
    "category": "Jaringan",
    "width": 90,
    "height": 30,
    "background": "",
    "foreground": "M 4 13 L 25 0 L 65 0 L 86 13 Z M 7.5 15 L 82.5 15 A 7.5 7.5 0 0 1 90 22.5 L 90 22.5 A 7.5 7.5 0 0 1 82.5 30 L 7.5 30 A 7.5 7.5 0 0 1 0 22.5 L 0 22.5 A 7.5 7.5 0 0 1 7.5 15 Z M 4 18 L 8 18 L 8 20 L 4 20 Z M 11 18 L 15 18 L 15 20 L 11 20 Z M 18 18 L 22 18 L 22 20 L 18 20 Z M 25 18 L 29 18 L 29 20 L 25 20 Z M 32 18 L 36 18 L 36 20 L 32 20 Z M 39 18 L 43 18 L 43 20 L 39 20 Z M 46 18 L 50 18 L 50 20 L 46 20 Z M 53 18 L 57 18 L 57 20 L 53 20 Z M 4.12 23 L 8.120000000000001 23 L 8.120000000000001 25 L 4.12 25 Z M 11 23 L 15 23 L 15 25 L 11 25 Z M 18 23 L 22 23 L 22 25 L 18 25 Z M 25 23 L 29 23 L 29 25 L 25 25 Z M 32 23 L 36 23 L 36 25 L 32 25 Z M 39 23 L 43 23 L 43 25 L 39 25 Z M 46 23 L 50 23 L 50 25 L 46 25 Z M 53 23 L 57 23 L 57 25 L 53 25 Z M 60 18 L 64 18 L 64 20 L 60 20 Z M 60 23 L 64 23 L 64 25 L 60 25 Z M 67 18 L 71 18 L 71 20 L 67 20 Z M 67 23 L 71 23 L 71 25 L 67 25 Z M 74 18 L 78 18 L 78 20 L 74 20 Z M 74 23 L 78 23 L 78 25 L 74 25 Z M 81 18 L 85 18 L 85 20 L 81 20 Z M 81 23 L 85 23 L 85 25 L 81 25 Z",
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
        "x": 0.02,
        "y": 0.51
      },
      {
        "name": "E",
        "x": 0.98,
        "y": 0.51
      },
      {
        "name": "NW",
        "x": 0.27,
        "y": 0
      },
      {
        "name": "SW",
        "x": 0.02,
        "y": 0.98
      },
      {
        "name": "NE",
        "x": 0.73,
        "y": 0
      },
      {
        "name": "SE",
        "x": 0.98,
        "y": 0.98
      }
    ]
  },
  {
    "id": "networks/pc",
    "label": "PC",
    "category": "Jaringan",
    "width": 100,
    "height": 70,
    "background": "",
    "foreground": "M 6.67 0 L 23.33 0 A 6.67 6.67 0 0 1 30 6.67 L 30 53.33 A 6.67 6.67 0 0 1 23.33 60 L 6.67 60 A 6.67 6.67 0 0 1 0 53.33 L 0 6.67 A 6.67 6.67 0 0 1 6.67 0 Z M 0 10 L 30 10 M 0 30 L 30 30 M 20 5 L 100 5 L 100 50 L 20 50 Z M 50 50 L 70 50 L 70 60 L 50 60 Z M 35 59 L 85 59 L 95 70 L 25 70 Z M 49 67.5 L 67 67.5 M 36 64.5 L 75 64.5 M 38 61.5 L 74 61.5 M 77 61.5 L 84 61.5 M 79 64.5 L 86 64.5 M 81 67.5 L 88 67.5 M 23 8 L 96 8 L 96 47 L 23 47 Z M 3 35 A 2 2 0 1 0 7 35 A 2 2 0 1 0 3 35 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.07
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
        "name": "SW",
        "x": 0,
        "y": 0.85
      },
      {
        "name": "NE",
        "x": 1,
        "y": 0.07
      },
      {
        "name": "SE",
        "x": 0.95,
        "y": 1
      }
    ]
  },
  {
    "id": "networks/phone-1",
    "label": "Phone 1",
    "category": "Jaringan",
    "width": 101.14,
    "height": 71.6,
    "background": "",
    "foreground": "M 3.47 27.2 A 14 14 0 0 1 1.77 13.8 A 15 15 0 0 1 9.87 5.8 A 200 200 0 0 1 50.47 0 A 200 200 0 0 1 91.67 6 A 14 14 0 0 1 99.47 22.2 A 14 14 0 0 1 88.87 33 L 71.87 21.5 A 15 15 0 0 1 73.17 12.7 A 200 200 0 0 0 50.47 11.4 A 200 200 0 0 0 27.67 12.7 A 15 15 0 0 1 29.07 21.4 Z M 10.27 48.6 A 60 60 0 0 0 33.37 13.8 L 39.07 13.3 L 39.07 19.3 L 61.87 19.3 L 61.87 13.4 L 67.67 13.8 A 60 60 0 0 0 90.47 48.4 L 90.57 71.6 L 10.27 71.6 Z M 32.87 43.2 A 18 18 0 0 0 50.47 60.2 A 18 18 0 0 0 68.07 43.2 A 18 18 0 0 0 50.47 25 A 18 18 0 0 0 32.87 43.2 Z M 39.17 43.2 A 11.5 11.5 0 0 1 50.47 31.2 A 11.5 11.5 0 0 1 61.87 43.2 A 11.5 11.5 0 0 1 50.47 54 A 11.5 11.5 0 0 1 39.17 43.2 Z",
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
        "y": 0.68
      },
      {
        "name": "E",
        "x": 0.9,
        "y": 0.68
      },
      {
        "name": "NW",
        "x": 0.08,
        "y": 0.09
      },
      {
        "name": "SW",
        "x": 0.1,
        "y": 1
      },
      {
        "name": "NE",
        "x": 0.92,
        "y": 0.09
      },
      {
        "name": "SE",
        "x": 0.9,
        "y": 1
      }
    ]
  },
  {
    "id": "networks/phone-2",
    "label": "Phone 2",
    "category": "Jaringan",
    "width": 100,
    "height": 90,
    "background": "",
    "foreground": "M 91 10 L 95 10 A 5 5 0 0 1 100 15 L 100 85 A 5 5 0 0 1 95 90 L 5 90 A 5 5 0 0 1 0 85 L 0 15 A 5 5 0 0 1 5 10 L 61 10 L 61 75 A 6 6 0 0 0 67 81 L 85 81 A 6 6 0 0 0 91 75 Z M 76 0 L 76 0 A 12 12 0 0 1 88 12 L 88 66 A 12 12 0 0 1 76 78 L 76 78 A 12 12 0 0 1 64 66 L 64 12 A 12 12 0 0 1 76 0 Z M 12 24 L 52 24 L 52 34 L 12 34 Z M 12 42 L 20 42 L 20 50 L 12 50 Z M 28 42 L 36 42 L 36 50 L 28 50 Z M 44 42 L 52 42 L 52 50 L 44 50 Z M 12 58 L 20 58 L 20 66 L 12 66 Z M 28 58 L 36 58 L 36 66 L 28 66 Z M 44 58 L 52 58 L 52 66 L 44 66 Z M 12 74 L 20 74 L 20 82 L 12 82 Z M 28 74 L 36 74 L 36 82 L 28 82 Z M 44 74 L 52 74 L 52 82 L 44 82 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.11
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
        "y": 0.12
      },
      {
        "name": "SW",
        "x": 0.02,
        "y": 0.98
      },
      {
        "name": "NE",
        "x": 0.98,
        "y": 0.12
      },
      {
        "name": "SE",
        "x": 0.98,
        "y": 0.98
      }
    ]
  },
  {
    "id": "networks/printer",
    "label": "Printer",
    "category": "Jaringan",
    "width": 100,
    "height": 100,
    "background": "",
    "foreground": "M 0 40 L 100 40 L 100 80 L 0 80 Z M 8 80 L 92 80 L 92 86 L 8 86 Z M 20 0 L 80 0 L 80 40 L 20 40 Z M 80 70 L 90 100 L 10 100 L 20 70 Z M 25 78 L 75 78 M 22 86 L 78 86 M 18 94 L 82 94 M 10 45 L 35 45 L 35 48 L 10 48 Z M 80 50 A 5 5 0 1 0 90 50 A 5 5 0 1 0 80 50 Z",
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
        "y": 0
      },
      {
        "name": "SW",
        "x": 0.1,
        "y": 1
      },
      {
        "name": "NE",
        "x": 0.8,
        "y": 0
      },
      {
        "name": "SE",
        "x": 0.9,
        "y": 1
      }
    ]
  },
  {
    "id": "networks/proxy-server",
    "label": "Proxy Server",
    "category": "Jaringan",
    "width": 103,
    "height": 107,
    "background": "",
    "foreground": "M 7.5 85 L 82.5 85 A 7.5 7.5 0 0 1 90 92.5 L 90 92.5 A 7.5 7.5 0 0 1 82.5 100 L 7.5 100 A 7.5 7.5 0 0 1 0 92.5 L 0 92.5 A 7.5 7.5 0 0 1 7.5 85 Z M 7.5 67.5 L 82.5 67.5 A 7.5 7.5 0 0 1 90 75 L 90 75 A 7.5 7.5 0 0 1 82.5 82.5 L 7.5 82.5 A 7.5 7.5 0 0 1 0 75 L 0 75 A 7.5 7.5 0 0 1 7.5 67.5 Z M 7.5 50 L 82.5 50 A 7.5 7.5 0 0 1 90 57.5 L 90 57.5 A 7.5 7.5 0 0 1 82.5 65 L 7.5 65 A 7.5 7.5 0 0 1 0 57.5 L 0 57.5 A 7.5 7.5 0 0 1 7.5 50 Z M 7.5 32.5 L 82.5 32.5 A 7.5 7.5 0 0 1 90 40 L 90 40 A 7.5 7.5 0 0 1 82.5 47.5 L 7.5 47.5 A 7.5 7.5 0 0 1 0 40 L 0 40 A 7.5 7.5 0 0 1 7.5 32.5 Z M 7.5 15 L 82.5 15 A 7.5 7.5 0 0 1 90 22.5 L 90 22.5 A 7.5 7.5 0 0 1 82.5 30 L 7.5 30 A 7.5 7.5 0 0 1 0 22.5 L 0 22.5 A 7.5 7.5 0 0 1 7.5 15 Z M 4 13 L 25 0 L 65 0 L 86 13 Z M 78 92.5 A 4 4 0 1 0 86 92.5 A 4 4 0 1 0 78 92.5 Z M 77.67 75 A 4 4 0 1 0 85.67 75 A 4 4 0 1 0 77.67 75 Z M 78 57.5 A 4 4 0 1 0 86 57.5 A 4 4 0 1 0 78 57.5 Z M 78 40 A 4 4 0 1 0 86 40 A 4 4 0 1 0 78 40 Z M 78 22.5 A 4 4 0 1 0 86 22.5 A 4 4 0 1 0 78 22.5 Z M 5 98 L 10 87 L 15 87 L 10 98 Z M 15 98 L 20 87 L 25 87 L 20 98 Z M 25 98 L 30 87 L 35 87 L 30 98 Z M 35 98 L 40 87 L 45 87 L 40 98 Z M 45 98 L 50 87 L 55 87 L 50 98 Z M 55 98 L 60 87 L 65 87 L 60 98 Z M 5 80.5 L 10 69.5 L 15 69.5 L 10 80.5 Z M 15 80.5 L 20 69.5 L 25 69.5 L 20 80.5 Z M 25 80.5 L 30 69.5 L 35 69.5 L 30 80.5 Z M 35 80.5 L 40 69.5 L 45 69.5 L 40 80.5 Z M 45 80.5 L 50 69.5 L 55 69.5 L 50 80.5 Z M 55 80.5 L 60 69.5 L 65 69.5 L 60 80.5 Z M 5 63 L 10 52 L 15 52 L 10 63 Z M 15 63 L 20 52 L 25 52 L 20 63 Z M 25 63 L 29.5 52 L 34.5 52 L 29.5 63 Z M 35 63 L 40 52 L 45 52 L 40 63 Z M 45 63 L 50 52 L 55 52 L 50 63 Z M 55 63 L 60 52 L 65 52 L 60 63 Z M 5 45.5 L 10 34.5 L 15 34.5 L 10 45.5 Z M 15 45.5 L 20 34.5 L 25 34.5 L 20 45.5 Z M 25 45.5 L 30 34.5 L 35 34.5 L 30 45.5 Z M 35 45.5 L 40 34.5 L 45 34.5 L 40 45.5 Z M 45 45.5 L 50 34.5 L 55 34.5 L 50 45.5 Z M 55 45.5 L 60 34.5 L 65 34.5 L 60 45.5 Z M 5 28 L 10 17 L 15 17 L 10 28 Z M 15 28 L 20 17 L 25 17 L 20 28 Z M 25 28 L 30 17 L 35 17 L 30 28 Z M 35 28 L 40 17 L 45 17 L 40 28 Z M 45 28 L 50 17 L 55 17 L 50 28 Z M 55 28 L 60 17 L 65 17 L 60 28 Z M 0 0 L 0 0 L 0 0 L 0 0 Z M 67 89 A 18 18 0 1 0 103 89 A 18 18 0 1 0 67 89 Z M 73.5 80 L 96.5 80 L 96.5 98 L 73.5 98 Z M 76 82.5 L 94 82.5 L 94 96 L 76 96 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.94
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.88,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0,
        "y": 0.14
      },
      {
        "name": "SW",
        "x": 0,
        "y": 0.93
      },
      {
        "name": "NE",
        "x": 0.88,
        "y": 0.14
      },
      {
        "name": "SE",
        "x": 0.95,
        "y": 0.95
      }
    ]
  },
  {
    "id": "networks/rack",
    "label": "Rack",
    "category": "Jaringan",
    "width": 50,
    "height": 100,
    "background": "",
    "foreground": "M 0 0 L 50 0 L 50 100 L 0 100 Z M 3 3 L 47 3 L 47 97 L 3 97 Z M 3 12 L 47 12 M 3 21 L 47 21 M 3 30 L 47 30 M 3 39 L 47 39 M 3 48 L 47 48 M 3 66 L 47 66 M 3 75 L 47 75 M 3 93 L 47 93 M 7 6 L 10 6 L 10 8 L 7 8 Z M 12 6 L 15 6 L 15 8 L 12 8 Z M 17 6 L 20 6 L 20 8 L 17 8 Z M 39.5 7.5 A 1.5 1.5 0 1 0 42.5 7.5 A 1.5 1.5 0 1 0 39.5 7.5 Z M 7 15 L 10 15 L 10 17 L 7 17 Z M 12 15 L 15 15 L 15 17 L 12 17 Z M 17 15 L 20 15 L 20 17 L 17 17 Z M 39.5 16.5 A 1.5 1.5 0 1 0 42.5 16.5 A 1.5 1.5 0 1 0 39.5 16.5 Z M 7 24 L 10 24 L 10 26 L 7 26 Z M 12 24 L 15 24 L 15 26 L 12 26 Z M 17 24 L 20 24 L 20 26 L 17 26 Z M 39.5 25.5 A 1.5 1.5 0 1 0 42.5 25.5 A 1.5 1.5 0 1 0 39.5 25.5 Z M 7 33 L 10 33 L 10 35 L 7 35 Z M 12 33 L 15 33 L 15 35 L 12 35 Z M 17 33 L 20 33 L 20 35 L 17 35 Z M 39.5 34.5 A 1.5 1.5 0 1 0 42.5 34.5 A 1.5 1.5 0 1 0 39.5 34.5 Z M 7 42 L 10 42 L 10 44 L 7 44 Z M 12 42 L 15 42 L 15 44 L 12 44 Z M 17 42 L 20 42 L 20 44 L 17 44 Z M 39.5 43.5 A 1.5 1.5 0 1 0 42.5 43.5 A 1.5 1.5 0 1 0 39.5 43.5 Z M 7 51 L 10 51 L 10 63 L 7 63 Z M 12 51 L 15 51 L 15 63 L 12 63 Z M 17 51 L 20 51 L 20 63 L 17 63 Z M 39.5 52.5 A 1.5 1.5 0 1 0 42.5 52.5 A 1.5 1.5 0 1 0 39.5 52.5 Z M 7 69 L 10 69 L 10 71 L 7 71 Z M 12 69 L 15 69 L 15 71 L 12 71 Z M 17 69 L 20 69 L 20 71 L 17 71 Z M 39.5 70.5 A 1.5 1.5 0 1 0 42.5 70.5 A 1.5 1.5 0 1 0 39.5 70.5 Z M 7 78 L 10 78 L 10 90 L 7 90 Z M 12 78 L 15 78 L 15 90 L 12 90 Z M 17 78 L 20 78 L 20 90 L 17 90 Z M 39.5 79.5 A 1.5 1.5 0 1 0 42.5 79.5 A 1.5 1.5 0 1 0 39.5 79.5 Z M 22 51 L 25 51 L 25 63 L 22 63 Z M 27 51 L 30 51 L 30 63 L 27 63 Z M 22 78 L 25 78 L 25 90 L 22 90 Z M 27 78 L 30 78 L 30 90 L 27 90 Z",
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
    "id": "networks/radio-tower",
    "label": "Radio Tower",
    "category": "Jaringan",
    "width": 53.34,
    "height": 98.8,
    "background": "",
    "foreground": "M 4.67 98.8 L 26.67 16.3 L 48.67 98.8 M 47.67 93.3 L 10.67 76.8 L 39.67 65.8 L 17.17 54.8 L 33.67 44.3 L 22.17 34.8 M 0 0 L 0 0 L 0 0 L 0 0 Z M 22.67 18.3 A 4 4 0 1 0 30.67 18.3 A 4 4 0 1 0 22.67 18.3 Z M 33.47 11.5 L 34.87 9.8 A 12 12 0 0 1 34.87 26.6 L 33.47 25 A 10 10 0 0 0 33.47 11.5 Z M 38.47 6.5 L 39.87 5.1 A 19 19 0 0 1 39.87 31.5 L 38.47 30.1 A 17 17 0 0 0 38.47 6.5 Z M 43.47 1.5 L 44.87 0 A 24 24 0 0 1 44.87 36.6 L 43.47 35.1 A 21.5 21.5 0 0 0 43.47 1.5 Z M 19.87 11.5 L 18.47 9.8 A 12 12 0 0 0 18.47 26.6 L 19.87 25 A 10 10 0 0 1 19.87 11.5 Z M 14.87 6.5 L 13.47 5.1 A 19 19 0 0 0 13.47 31.5 L 14.87 30.1 A 17 17 0 0 1 14.87 6.5 Z M 9.87 1.5 L 8.47 0 A 24 24 0 0 0 8.47 36.6 L 9.87 35.1 A 21.5 21.5 0 0 1 9.87 1.5 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.15
      },
      {
        "name": "S1",
        "x": 0.09,
        "y": 1
      },
      {
        "name": "S2",
        "x": 0.5,
        "y": 1
      },
      {
        "name": "S3",
        "x": 0.91,
        "y": 1
      },
      {
        "name": "W",
        "x": 0.33,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.67,
        "y": 0.5
      }
    ]
  },
  {
    "id": "networks/router",
    "label": "Router",
    "category": "Jaringan",
    "width": 100,
    "height": 29,
    "background": "",
    "foreground": "M 12.5 0 L 87.5 0 A 12.5 12.5 0 0 1 100 12.5 L 100 12.5 A 12.5 12.5 0 0 1 87.5 25 L 12.5 25 A 12.5 12.5 0 0 1 0 12.5 L 0 12.5 A 12.5 12.5 0 0 1 12.5 0 Z M 10 25 L 90 25 L 90 29 L 10 29 Z M 3 7 L 9 7 L 9 10 L 7 10 L 7 11 L 5 11 L 5 10 L 3 10 Z M 11.5 7 L 17.5 7 L 17.5 10 L 15.5 10 L 15.5 11 L 13.5 11 L 13.5 10 L 11.5 10 Z M 20 7 L 26 7 L 26 10 L 24 10 L 24 11 L 22 11 L 22 10 L 20 10 Z M 28.5 7 L 34.5 7 L 34.5 10 L 32.5 10 L 32.5 11 L 30.5 11 L 30.5 10 L 28.5 10 Z M 37 7 L 43 7 L 43 10 L 41 10 L 41 11 L 39 11 L 39 10 L 37 10 Z M 45.5 7 L 51.5 7 L 51.5 10 L 49.5 10 L 49.5 11 L 47.5 11 L 47.5 10 L 45.5 10 Z M 54 7 L 60 7 L 60 10 L 58 10 L 58 11 L 56 11 L 56 10 L 54 10 Z M 62.5 7 L 68.5 7 L 68.5 10 L 66.5 10 L 66.5 11 L 64.5 11 L 64.5 10 L 62.5 10 Z M 80 12.5 A 8 8 0 1 0 96 12.5 A 8 8 0 1 0 80 12.5 Z M 73 5 A 2 2 0 1 0 77 5 A 2 2 0 1 0 73 5 Z M 73 20 A 2 2 0 1 0 77 20 A 2 2 0 1 0 73 20 Z M 73 12.5 A 2 2 0 1 0 77 12.5 A 2 2 0 1 0 73 12.5 Z M 63.5 17 A 2 2 0 1 0 67.5 17 A 2 2 0 1 0 63.5 17 Z M 55 17 A 2 2 0 1 0 59 17 A 2 2 0 1 0 55 17 Z M 46.5 17 A 2 2 0 1 0 50.5 17 A 2 2 0 1 0 46.5 17 Z M 38 17 A 2 2 0 1 0 42 17 A 2 2 0 1 0 38 17 Z M 29.5 17 A 2 2 0 1 0 33.5 17 A 2 2 0 1 0 29.5 17 Z M 21 17 A 2 2 0 1 0 25 17 A 2 2 0 1 0 21 17 Z M 12.5 17 A 2 2 0 1 0 16.5 17 A 2 2 0 1 0 12.5 17 Z M 4 17 A 2 2 0 1 0 8 17 A 2 2 0 1 0 4 17 Z M 88 7 L 88 18 M 81.5 12.5 L 85.5 12.5 M 90.5 12.5 L 94.5 12.5 M 86 9 L 88 7 L 90 9 M 86 16 L 88 18 L 90 16 M 83.5 10.5 L 85.5 12.5 L 83.5 14.5 M 92.5 10.5 L 90.5 12.5 L 92.5 14.5",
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
        "x": 0.05,
        "y": 0.05
      },
      {
        "name": "SW",
        "x": 0.1,
        "y": 1
      },
      {
        "name": "NE",
        "x": 0.95,
        "y": 0.05
      },
      {
        "name": "SE",
        "x": 0.9,
        "y": 1
      }
    ]
  },
  {
    "id": "networks/satellite",
    "label": "Satellite",
    "category": "Jaringan",
    "width": 100,
    "height": 100,
    "background": "",
    "foreground": "M 28 60 L 58 30 A 10 10 0 0 1 70 42 L 40 72 A 20 20 0 0 1 40 85 A 30 30 0 0 1 15 60 A 20 20 0 0 1 28 60 Z M 15 0 L 45 30 L 30 45 L 0 15 Z M 70 55 L 100 85 L 85 100 L 55 70 Z M 92.5 77.12 L 77.25 92.88 M 85 70 L 70 85 M 77.5 62.5 L 62.5 77.5 M 22.5 7.5 L 7.5 22.5 M 30 15 L 15 30 M 37.5 22.5 L 22.5 37.5 M 16.7 66 L 19.5 80.5 L 38.5 80 M 7.5 7.5 L 37.5 37.5 M 62.5 62.5 L 92.5 92.5 M 0 0 L 0 0 L 0 0 L 0 0 Z M 39.5 35.5 L 46 42 L 42 46 L 35.5 39.5 Z M 56 52 L 64.5 60.5 L 60.5 64.5 L 52 56 A 4 4 0 0 1 56 52 Z M 51 37 A 15 15 0 0 1 63 49 M 38 50 A 15 15 0 0 1 50 62 M 36 52 A 15 15 0 0 1 48 64 M 28 60 A 20 20 0 0 1 40 72 M 15 60 A 30 30 0 0 1 40 85 M 54 38 L 41 51 M 56.5 39.5 L 43.5 52.5 M 17 81 A 2 2 0 1 0 21 81 A 2 2 0 1 0 17 81 Z M 14 81 A 5 5 0 0 0 19 86 L 19 88 A 7 7 0 0 1 12 81 Z M 9 81 A 10 10 0 0 0 19 91 L 19 93 A 12 12 0 0 1 7 81 Z M 4 81 A 15 15 0 0 0 19 96 L 19 98 A 17 17 0 0 1 2 81 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.58,
        "y": 0.3
      },
      {
        "name": "S",
        "x": 0.4,
        "y": 0.85
      },
      {
        "name": "W",
        "x": 0.15,
        "y": 0.6
      },
      {
        "name": "E",
        "x": 0.7,
        "y": 0.42
      },
      {
        "name": "NW1",
        "x": 0,
        "y": 0.15
      },
      {
        "name": "NW2",
        "x": 0.15,
        "y": 0
      },
      {
        "name": "SW",
        "x": 0.07,
        "y": 0.93
      },
      {
        "name": "SE1",
        "x": 0.85,
        "y": 1
      },
      {
        "name": "SE2",
        "x": 1,
        "y": 0.85
      }
    ]
  },
  {
    "id": "networks/satellite-dish",
    "label": "Satellite Dish",
    "category": "Jaringan",
    "width": 87.43,
    "height": 100,
    "background": "",
    "foreground": "M 7.43 15 A 100 100 0 0 1 72.43 80 A 50 50 0 0 1 7.43 15 Z M 2.43 100 L 5.43 55 A 50 50 0 0 0 32.43 82 L 37.43 100 Z M 57.43 15 A 15 15 0 0 1 72.43 30 L 70.43 30 A 13 13 0 0 0 57.43 17 Z M 57.43 7 A 23 23 0 0 1 80.43 30 L 78.43 30 A 21 21 0 0 0 57.43 9 Z M 57.43 0 A 30 30 0 0 1 87.43 30 L 85.43 30 A 28 28 0 0 0 57.43 2 Z M 7.43 15 A 100 100 0 0 0 72.43 80.29 M 28.93 51.5 L 57.43 30 L 35.93 58.5 Z M 54.43 30 A 3 3 0 1 0 60.43 30 A 3 3 0 1 0 54.43 30 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.35
      },
      {
        "name": "S",
        "x": 0.43,
        "y": 1
      },
      {
        "name": "W",
        "x": 0.07,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.65,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.08,
        "y": 0.15
      },
      {
        "name": "SW",
        "x": 0.03,
        "y": 1
      },
      {
        "name": "NE",
        "x": 0.91,
        "y": 0.09
      },
      {
        "name": "SE",
        "x": 0.83,
        "y": 0.8
      }
    ]
  },
  {
    "id": "networks/scanner",
    "label": "Scanner",
    "category": "Jaringan",
    "width": 99.6,
    "height": 74.07,
    "background": "",
    "foreground": "M 99.6 48.67 A 11.58 11.58 0 0 1 96.13 55.04 L 62.54 72.42 A 11.58 11.58 0 0 1 52.12 72.42 L 2.32 49.25 A 8.11 8.11 0 0 1 0 44.62 A 11.58 11.58 0 0 1 3.47 37.67 L 34.74 11.03 A 23.16 23.16 0 0 1 41.69 7.56 L 67.17 0.61 A 6.95 6.95 0 0 1 74.12 2.93 L 39.38 28.41 L 99.6 48.67 Z M 39.38 31.88 L 91.49 49.25 L 56.75 66.62 L 8.11 44.62 Z M 73 2.97 L 39 11.97 L 1 44.57 L 56.7 69.97 L 99 48.97 M 40 27.97 L 2 43.97",
    "connections": [
      {
        "name": "N",
        "x": 0.7,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.58,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.6
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.66
      }
    ]
  },
  {
    "id": "networks/secured",
    "label": "Secured",
    "category": "Jaringan",
    "width": 80,
    "height": 100,
    "background": "",
    "foreground": "M 0 45 L 10 45 L 10 30 A 30 30 0 0 1 40 0 A 30 30 0 0 1 70 30 L 70 45 L 80 45 L 80 100 L 0 100 Z Z M 20 45 L 60 45 L 60 30 A 20 20 0 0 0 40 10 A 20 20 0 0 0 20 30 Z",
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
        "name": "SW",
        "x": 0,
        "y": 1
      },
      {
        "name": "SE",
        "x": 1,
        "y": 1
      }
    ]
  },
  {
    "id": "networks/security-camera",
    "label": "Security Camera",
    "category": "Jaringan",
    "width": 96.5,
    "height": 71.66,
    "background": "",
    "foreground": "M 0 35.66 L 0 71.66 L 5 71.66 A 5 5 0 0 0 10 66.66 L 10 56.66 L 35 56.66 L 45 41.66 L 75 61.66 L 81.8 51.66 L 73 55.66 L 20 20.36 L 17.8 23.46 L 40.2 38.46 L 32 50.66 L 10 50.66 L 10 40.66 A 5 5 0 0 0 5 35.66 Z M 18.7 13.46 L 73.3 50.26 L 93 41.66 L 33 1.66 A 5 5 0 0 0 26 2.66 Z M 90.5 47.66 L 80.9 62.46 L 86.8 66.36 L 96.5 51.66 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.3,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.36,
        "y": 0.79
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.88,
        "y": 0.5
      },
      {
        "name": "SW",
        "x": 0,
        "y": 1
      },
      {
        "name": "SE",
        "x": 0.9,
        "y": 0.93
      }
    ]
  },
  {
    "id": "networks/server",
    "label": "Server",
    "category": "Jaringan",
    "width": 90,
    "height": 100,
    "background": "",
    "foreground": "M 7.5 85 L 82.5 85 A 7.5 7.5 0 0 1 90 92.5 L 90 92.5 A 7.5 7.5 0 0 1 82.5 100 L 7.5 100 A 7.5 7.5 0 0 1 0 92.5 L 0 92.5 A 7.5 7.5 0 0 1 7.5 85 Z M 7.5 67.5 L 82.5 67.5 A 7.5 7.5 0 0 1 90 75 L 90 75 A 7.5 7.5 0 0 1 82.5 82.5 L 7.5 82.5 A 7.5 7.5 0 0 1 0 75 L 0 75 A 7.5 7.5 0 0 1 7.5 67.5 Z M 7.5 50 L 82.5 50 A 7.5 7.5 0 0 1 90 57.5 L 90 57.5 A 7.5 7.5 0 0 1 82.5 65 L 7.5 65 A 7.5 7.5 0 0 1 0 57.5 L 0 57.5 A 7.5 7.5 0 0 1 7.5 50 Z M 7.5 32.5 L 82.5 32.5 A 7.5 7.5 0 0 1 90 40 L 90 40 A 7.5 7.5 0 0 1 82.5 47.5 L 7.5 47.5 A 7.5 7.5 0 0 1 0 40 L 0 40 A 7.5 7.5 0 0 1 7.5 32.5 Z M 7.5 15 L 82.5 15 A 7.5 7.5 0 0 1 90 22.5 L 90 22.5 A 7.5 7.5 0 0 1 82.5 30 L 7.5 30 A 7.5 7.5 0 0 1 0 22.5 L 0 22.5 A 7.5 7.5 0 0 1 7.5 15 Z M 4 13 L 25 0 L 65 0 L 86 13 Z M 78 92.5 A 4 4 0 1 0 86 92.5 A 4 4 0 1 0 78 92.5 Z M 77.67 75 A 4 4 0 1 0 85.67 75 A 4 4 0 1 0 77.67 75 Z M 78 57.5 A 4 4 0 1 0 86 57.5 A 4 4 0 1 0 78 57.5 Z M 78 40 A 4 4 0 1 0 86 40 A 4 4 0 1 0 78 40 Z M 78 22.5 A 4 4 0 1 0 86 22.5 A 4 4 0 1 0 78 22.5 Z M 5 98 L 10 87 L 15 87 L 10 98 Z M 15 98 L 20 87 L 25 87 L 20 98 Z M 25 98 L 30 87 L 35 87 L 30 98 Z M 35 98 L 40 87 L 45 87 L 40 98 Z M 45 98 L 50 87 L 55 87 L 50 98 Z M 55 98 L 60 87 L 65 87 L 60 98 Z M 5 80.5 L 10 69.5 L 15 69.5 L 10 80.5 Z M 15 80.5 L 20 69.5 L 25 69.5 L 20 80.5 Z M 25 80.5 L 30 69.5 L 35 69.5 L 30 80.5 Z M 35 80.5 L 40 69.5 L 45 69.5 L 40 80.5 Z M 45 80.5 L 50 69.5 L 55 69.5 L 50 80.5 Z M 55 80.5 L 60 69.5 L 65 69.5 L 60 80.5 Z M 5 63 L 10 52 L 15 52 L 10 63 Z M 15 63 L 20 52 L 25 52 L 20 63 Z M 25 63 L 29.5 52 L 34.5 52 L 29.5 63 Z M 35 63 L 40 52 L 45 52 L 40 63 Z M 45 63 L 50 52 L 55 52 L 50 63 Z M 55 63 L 60 52 L 65 52 L 60 63 Z M 5 45.5 L 10 34.5 L 15 34.5 L 10 45.5 Z M 15 45.5 L 20 34.5 L 25 34.5 L 20 45.5 Z M 25 45.5 L 30 34.5 L 35 34.5 L 30 45.5 Z M 35 45.5 L 40 34.5 L 45 34.5 L 40 45.5 Z M 45 45.5 L 50 34.5 L 55 34.5 L 50 45.5 Z M 55 45.5 L 60 34.5 L 65 34.5 L 60 45.5 Z M 5 28 L 10 17 L 15 17 L 10 28 Z M 15 28 L 20 17 L 25 17 L 20 28 Z M 25 28 L 30 17 L 35 17 L 30 28 Z M 35 28 L 40 17 L 45 17 L 40 28 Z M 45 28 L 50 17 L 55 17 L 50 28 Z M 55 28 L 60 17 L 65 17 L 60 28 Z",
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
        "y": 1
      },
      {
        "name": "NE",
        "x": 1,
        "y": 0.15
      },
      {
        "name": "SE",
        "x": 1,
        "y": 1
      }
    ]
  },
  {
    "id": "networks/server-storage",
    "label": "Server Storage",
    "category": "Jaringan",
    "width": 103,
    "height": 106.11,
    "background": "",
    "foreground": "M 7.5 85 L 82.5 85 A 7.5 7.5 0 0 1 90 92.5 L 90 92.5 A 7.5 7.5 0 0 1 82.5 100 L 7.5 100 A 7.5 7.5 0 0 1 0 92.5 L 0 92.5 A 7.5 7.5 0 0 1 7.5 85 Z M 7.5 67.5 L 82.5 67.5 A 7.5 7.5 0 0 1 90 75 L 90 75 A 7.5 7.5 0 0 1 82.5 82.5 L 7.5 82.5 A 7.5 7.5 0 0 1 0 75 L 0 75 A 7.5 7.5 0 0 1 7.5 67.5 Z M 7.5 50 L 82.5 50 A 7.5 7.5 0 0 1 90 57.5 L 90 57.5 A 7.5 7.5 0 0 1 82.5 65 L 7.5 65 A 7.5 7.5 0 0 1 0 57.5 L 0 57.5 A 7.5 7.5 0 0 1 7.5 50 Z M 7.5 32.5 L 82.5 32.5 A 7.5 7.5 0 0 1 90 40 L 90 40 A 7.5 7.5 0 0 1 82.5 47.5 L 7.5 47.5 A 7.5 7.5 0 0 1 0 40 L 0 40 A 7.5 7.5 0 0 1 7.5 32.5 Z M 7.5 15 L 82.5 15 A 7.5 7.5 0 0 1 90 22.5 L 90 22.5 A 7.5 7.5 0 0 1 82.5 30 L 7.5 30 A 7.5 7.5 0 0 1 0 22.5 L 0 22.5 A 7.5 7.5 0 0 1 7.5 15 Z M 4 13 L 25 0 L 65 0 L 86 13 Z M 78 92.5 A 4 4 0 1 0 86 92.5 A 4 4 0 1 0 78 92.5 Z M 77.67 75 A 4 4 0 1 0 85.67 75 A 4 4 0 1 0 77.67 75 Z M 78 57.5 A 4 4 0 1 0 86 57.5 A 4 4 0 1 0 78 57.5 Z M 78 40 A 4 4 0 1 0 86 40 A 4 4 0 1 0 78 40 Z M 78 22.5 A 4 4 0 1 0 86 22.5 A 4 4 0 1 0 78 22.5 Z M 5 98 L 10 87 L 15 87 L 10 98 Z M 15 98 L 20 87 L 25 87 L 20 98 Z M 25 98 L 30 87 L 35 87 L 30 98 Z M 35 98 L 40 87 L 45 87 L 40 98 Z M 45 98 L 50 87 L 55 87 L 50 98 Z M 55 98 L 60 87 L 65 87 L 60 98 Z M 5 80.5 L 10 69.5 L 15 69.5 L 10 80.5 Z M 15 80.5 L 20 69.5 L 25 69.5 L 20 80.5 Z M 25 80.5 L 30 69.5 L 35 69.5 L 30 80.5 Z M 35 80.5 L 40 69.5 L 45 69.5 L 40 80.5 Z M 45 80.5 L 50 69.5 L 55 69.5 L 50 80.5 Z M 55 80.5 L 60 69.5 L 65 69.5 L 60 80.5 Z M 5 63 L 10 52 L 15 52 L 10 63 Z M 15 63 L 20 52 L 25 52 L 20 63 Z M 25 63 L 29.5 52 L 34.5 52 L 29.5 63 Z M 35 63 L 40 52 L 45 52 L 40 63 Z M 45 63 L 50 52 L 55 52 L 50 63 Z M 55 63 L 60 52 L 65 52 L 60 63 Z M 5 45.5 L 10 34.5 L 15 34.5 L 10 45.5 Z M 15 45.5 L 20 34.5 L 25 34.5 L 20 45.5 Z M 25 45.5 L 30 34.5 L 35 34.5 L 30 45.5 Z M 35 45.5 L 40 34.5 L 45 34.5 L 40 45.5 Z M 45 45.5 L 50 34.5 L 55 34.5 L 50 45.5 Z M 55 45.5 L 60 34.5 L 65 34.5 L 60 45.5 Z M 5 28 L 10 17 L 15 17 L 10 28 Z M 15 28 L 20 17 L 25 17 L 20 28 Z M 25 28 L 30 17 L 35 17 L 30 28 Z M 35 28 L 40 17 L 45 17 L 40 28 Z M 45 28 L 50 17 L 55 17 L 50 28 Z M 55 28 L 60 17 L 65 17 L 60 28 Z M 0 0 L 0 0 L 0 0 L 0 0 Z M 66 94.5 A 13.5 3 0 0 1 103 94.5 L 103 102 A 13.5 3 0 1 1 66 102 Z M 66 85 A 13.5 3 0 0 1 103 85 L 103 92.5 A 13.5 3 0 1 1 66 92.5 Z M 66 76 A 13.5 3 0 0 1 103 76 L 103 83 A 13.5 3 0 1 1 66 83 Z M 66 94.5 A 13.5 3 0 1 0 103 94.5 M 66 85 A 13.5 3 0 1 0 103 85 M 66 76 A 13.5 3 0 1 0 103 76",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.94
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.88,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0,
        "y": 0.14
      },
      {
        "name": "SW",
        "x": 0,
        "y": 0.93
      },
      {
        "name": "NE",
        "x": 0.87,
        "y": 0.14
      },
      {
        "name": "SE",
        "x": 1,
        "y": 0.97
      }
    ]
  },
  {
    "id": "networks/storage",
    "label": "Storage",
    "category": "Jaringan",
    "width": 100,
    "height": 100,
    "background": "",
    "foreground": "M 0 65 A 50 15 0 0 1 100 65 L 100 85 A 50 15 0 1 1 0 85 Z M 0 40 A 50 15 0 0 1 100 40 L 100 60 A 50 15 0 1 1 0 60 Z M 0 15 A 50 15 0 0 1 100 15 L 100 35 A 50 15 0 1 1 0 35 Z M 0 65 A 50 15 0 1 0 100 65 M 0 40 A 50 15 0 1 0 100 40 M 0 15 A 50 15 0 1 0 100 15",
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
        "y": 0.86
      },
      {
        "name": "NE",
        "x": 1,
        "y": 0.15
      },
      {
        "name": "SE",
        "x": 1,
        "y": 0.86
      }
    ]
  },
  {
    "id": "networks/supercomputer",
    "label": "Supercomputer",
    "category": "Jaringan",
    "width": 100,
    "height": 100,
    "background": "",
    "foreground": "M 50 100 L 22 97 L 0 84 L 0 65 L 22 52 L 25 51.5 L 25 8 L 37 1 L 50 0 L 63 1 L 75 8 L 75 51.5 L 78 52 L 100 65 L 100 84 L 78 97 Z M 25 8 L 25 65 L 0 65 M 37 15 L 37 72 L 22 78 L 22 97 M 50 16 L 50 100 M 63 15 L 63 72 L 78 78 L 78 97 M 75 8 L 75 65 L 100 65 M 25 65 L 37 72 L 50 73 L 63 72 L 75 65 M 0 65 L 22 78 L 50 81 L 78 78 L 100 65 M 22 52 L 25 53.5 M 78 52 L 75 53.5 M 25 8 L 37 15 L 50 16 L 63 15 L 75 8",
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
        "name": "W1",
        "x": 0.25,
        "y": 0.5
      },
      {
        "name": "E1",
        "x": 0.75,
        "y": 0.5
      },
      {
        "name": "W2",
        "x": 0,
        "y": 0.65
      },
      {
        "name": "E2",
        "x": 1,
        "y": 0.65
      },
      {
        "name": "NW",
        "x": 0.25,
        "y": 0.08
      },
      {
        "name": "SW",
        "x": 0,
        "y": 0.84
      },
      {
        "name": "NE",
        "x": 0.75,
        "y": 0.08
      },
      {
        "name": "SE",
        "x": 1,
        "y": 0.84
      }
    ]
  },
  {
    "id": "networks/switch",
    "label": "Switch",
    "category": "Jaringan",
    "width": 100,
    "height": 29,
    "background": "",
    "foreground": "M 12.5 0 L 87.5 0 A 12.5 12.5 0 0 1 100 12.5 L 100 12.5 A 12.5 12.5 0 0 1 87.5 25 L 12.5 25 A 12.5 12.5 0 0 1 0 12.5 L 0 12.5 A 12.5 12.5 0 0 1 12.5 0 Z M 10 25 L 90 25 L 90 29 L 10 29 Z M 80 12.5 A 8 8 0 1 0 96 12.5 A 8 8 0 1 0 80 12.5 Z M 73 5 A 2 2 0 1 0 77 5 A 2 2 0 1 0 73 5 Z M 73 20 A 2 2 0 1 0 77 20 A 2 2 0 1 0 73 20 Z M 73 12.5 A 2 2 0 1 0 77 12.5 A 2 2 0 1 0 73 12.5 Z M 63.5 17 A 2 2 0 1 0 67.5 17 A 2 2 0 1 0 63.5 17 Z M 55 17 A 2 2 0 1 0 59 17 A 2 2 0 1 0 55 17 Z M 46.5 17 A 2 2 0 1 0 50.5 17 A 2 2 0 1 0 46.5 17 Z M 38 17 A 2 2 0 1 0 42 17 A 2 2 0 1 0 38 17 Z M 29.5 17 A 2 2 0 1 0 33.5 17 A 2 2 0 1 0 29.5 17 Z M 21 17 A 2 2 0 1 0 25 17 A 2 2 0 1 0 21 17 Z M 12.5 17 A 2 2 0 1 0 16.5 17 A 2 2 0 1 0 12.5 17 Z M 4 17 A 2 2 0 1 0 8 17 A 2 2 0 1 0 4 17 Z M 3 7 L 9 7 L 9 10 L 7 10 L 7 11 L 5 11 L 5 10 L 3 10 Z M 11.5 7 L 17.5 7 L 17.5 10 L 15.5 10 L 15.5 11 L 13.5 11 L 13.5 10 L 11.5 10 Z M 20 7 L 26 7 L 26 10 L 24 10 L 24 11 L 22 11 L 22 10 L 20 10 Z M 28.5 7 L 34.5 7 L 34.5 10 L 32.5 10 L 32.5 11 L 30.5 11 L 30.5 10 L 28.5 10 Z M 37 7 L 43 7 L 43 10 L 41 10 L 41 11 L 39 11 L 39 10 L 37 10 Z M 45.5 7 L 51.5 7 L 51.5 10 L 49.5 10 L 49.5 11 L 47.5 11 L 47.5 10 L 45.5 10 Z M 54 7 L 60 7 L 60 10 L 58 10 L 58 11 L 56 11 L 56 10 L 54 10 Z M 62.5 7 L 68.5 7 L 68.5 10 L 66.5 10 L 66.5 11 L 64.5 11 L 64.5 10 L 62.5 10 Z M 82 9 L 84 7 L 86 9 M 82 16 L 84 18 L 86 16 M 90 9 L 92 7 L 94 9 M 90 16 L 92 18 L 94 16 M 92 18 L 92 15 L 84 10 L 84 7 M 84 18 L 84 15 L 92 10 L 92 7",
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
        "x": 0.05,
        "y": 0.05
      },
      {
        "name": "SW",
        "x": 0.1,
        "y": 1
      },
      {
        "name": "NE",
        "x": 0.95,
        "y": 0.05
      },
      {
        "name": "SE",
        "x": 0.9,
        "y": 1
      }
    ]
  },
  {
    "id": "networks/tablet",
    "label": "Tablet",
    "category": "Jaringan",
    "width": 100,
    "height": 68.5,
    "background": "",
    "foreground": "M 5.5 0 A 5.5 5.5 0 0 0 0 5.5 L 0 63 A 5.5 5.5 0 0 0 5.5 68.5 L 94.5 68.5 A 5.5 5.5 0 0 0 100 63 L 100 5.5 A 5.5 5.5 0 0 0 94.5 0 Z M 7.8 7.7 L 92.3 7.7 L 92.3 60.5 L 7.8 60.5 Z M 49.42 4 A 0.58 0.58 0 1 0 50.58 4 A 0.58 0.58 0 1 0 49.42 4 Z",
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
        "x": 0.01,
        "y": 0.02
      },
      {
        "name": "SW",
        "x": 0.01,
        "y": 0.98
      },
      {
        "name": "NE",
        "x": 0.99,
        "y": 0.02
      },
      {
        "name": "SE",
        "x": 0.99,
        "y": 0.98
      }
    ]
  },
  {
    "id": "networks/tape-storage",
    "label": "Tape Storage",
    "category": "Jaringan",
    "width": 103,
    "height": 100,
    "background": "",
    "foreground": "M 7.5 85 L 82.5 85 A 7.5 7.5 0 0 1 90 92.5 L 90 92.5 A 7.5 7.5 0 0 1 82.5 100 L 7.5 100 A 7.5 7.5 0 0 1 0 92.5 L 0 92.5 A 7.5 7.5 0 0 1 7.5 85 Z M 7.5 67.5 L 82.5 67.5 A 7.5 7.5 0 0 1 90 75 L 90 75 A 7.5 7.5 0 0 1 82.5 82.5 L 7.5 82.5 A 7.5 7.5 0 0 1 0 75 L 0 75 A 7.5 7.5 0 0 1 7.5 67.5 Z M 7.5 50 L 82.5 50 A 7.5 7.5 0 0 1 90 57.5 L 90 57.5 A 7.5 7.5 0 0 1 82.5 65 L 7.5 65 A 7.5 7.5 0 0 1 0 57.5 L 0 57.5 A 7.5 7.5 0 0 1 7.5 50 Z M 7.5 32.5 L 82.5 32.5 A 7.5 7.5 0 0 1 90 40 L 90 40 A 7.5 7.5 0 0 1 82.5 47.5 L 7.5 47.5 A 7.5 7.5 0 0 1 0 40 L 0 40 A 7.5 7.5 0 0 1 7.5 32.5 Z M 7.5 15 L 82.5 15 A 7.5 7.5 0 0 1 90 22.5 L 90 22.5 A 7.5 7.5 0 0 1 82.5 30 L 7.5 30 A 7.5 7.5 0 0 1 0 22.5 L 0 22.5 A 7.5 7.5 0 0 1 7.5 15 Z M 4 13 L 25 0 L 65 0 L 86 13 Z M 78 92.5 A 4 4 0 1 0 86 92.5 A 4 4 0 1 0 78 92.5 Z M 77.67 75 A 4 4 0 1 0 85.67 75 A 4 4 0 1 0 77.67 75 Z M 78 57.5 A 4 4 0 1 0 86 57.5 A 4 4 0 1 0 78 57.5 Z M 78 40 A 4 4 0 1 0 86 40 A 4 4 0 1 0 78 40 Z M 78 22.5 A 4 4 0 1 0 86 22.5 A 4 4 0 1 0 78 22.5 Z M 5 98 L 10 87 L 15 87 L 10 98 Z M 15 98 L 20 87 L 25 87 L 20 98 Z M 25 98 L 30 87 L 35 87 L 30 98 Z M 35 98 L 40 87 L 45 87 L 40 98 Z M 45 98 L 50 87 L 55 87 L 50 98 Z M 55 98 L 60 87 L 65 87 L 60 98 Z M 5 80.5 L 10 69.5 L 15 69.5 L 10 80.5 Z M 15 80.5 L 20 69.5 L 25 69.5 L 20 80.5 Z M 25 80.5 L 30 69.5 L 35 69.5 L 30 80.5 Z M 35 80.5 L 40 69.5 L 45 69.5 L 40 80.5 Z M 45 80.5 L 50 69.5 L 55 69.5 L 50 80.5 Z M 55 80.5 L 60 69.5 L 65 69.5 L 60 80.5 Z M 5 63 L 10 52 L 15 52 L 10 63 Z M 15 63 L 20 52 L 25 52 L 20 63 Z M 25 63 L 29.5 52 L 34.5 52 L 29.5 63 Z M 35 63 L 40 52 L 45 52 L 40 63 Z M 45 63 L 50 52 L 55 52 L 50 63 Z M 55 63 L 60 52 L 65 52 L 60 63 Z M 5 45.5 L 10 34.5 L 15 34.5 L 10 45.5 Z M 15 45.5 L 20 34.5 L 25 34.5 L 20 45.5 Z M 25 45.5 L 30 34.5 L 35 34.5 L 30 45.5 Z M 35 45.5 L 40 34.5 L 45 34.5 L 40 45.5 Z M 45 45.5 L 50 34.5 L 55 34.5 L 50 45.5 Z M 55 45.5 L 60 34.5 L 65 34.5 L 60 45.5 Z M 5 28 L 10 17 L 15 17 L 10 28 Z M 15 28 L 20 17 L 25 17 L 20 28 Z M 25 28 L 30 17 L 35 17 L 30 28 Z M 35 28 L 40 17 L 45 17 L 40 28 Z M 45 28 L 50 17 L 55 17 L 50 28 Z M 55 28 L 60 17 L 65 17 L 60 28 Z M 0 0 L 0 0 L 0 0 L 0 0 Z M 65 87 A 8 8 0 1 0 81 87 A 8 8 0 1 0 65 87 Z M 87 87 A 8 8 0 1 0 103 87 A 8 8 0 1 0 87 87 Z M 73 95 L 95 95",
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
        "x": 0.87,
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
        "y": 0.99
      },
      {
        "name": "NE",
        "x": 0.87,
        "y": 0.15
      },
      {
        "name": "SE",
        "x": 0.97,
        "y": 0.94
      }
    ]
  },
  {
    "id": "networks/terminal",
    "label": "Terminal",
    "category": "Jaringan",
    "width": 80,
    "height": 65,
    "background": "",
    "foreground": "M 0 0 L 80 0 L 80 45 L 0 45 Z M 30 45 L 50 45 L 50 55 L 30 55 Z M 15 54 L 65 54 L 75 65 L 5 65 Z M 29 62.5 L 47 62.5 M 16 59.5 L 55 59.5 M 18 56.5 L 54 56.5 M 57 56.5 L 64 56.5 M 59 59.5 L 66 59.5 M 61 62.5 L 68 62.5 M 3 3 L 76 3 L 76 42 L 3 42 Z",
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
        "name": "SW",
        "x": 0.07,
        "y": 1
      },
      {
        "name": "NE",
        "x": 1,
        "y": 0
      },
      {
        "name": "SE",
        "x": 0.93,
        "y": 1
      }
    ]
  },
  {
    "id": "networks/unsecure",
    "label": "Unsecure",
    "category": "Jaringan",
    "width": 80,
    "height": 100,
    "background": "",
    "foreground": "M 0 100 L 0 45 L 10 45 L 10 30 A 30 30 0 0 1 40 0 A 30 30 0 0 1 70 30 L 60 30 A 20 20 0 0 0 40 10 A 20 20 0 0 0 20 30 L 20 45 L 80 45 L 80 100 Z",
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
        "name": "SW",
        "x": 0,
        "y": 1
      },
      {
        "name": "SE",
        "x": 1,
        "y": 1
      }
    ]
  },
  {
    "id": "networks/ups-enterprise",
    "label": "UPS Enterprise",
    "category": "Jaringan",
    "width": 100,
    "height": 100,
    "background": "",
    "foreground": "M 0 0 L 100 0 L 100 100 L 0 100 Z M 80 0 L 80 95 M 60 0 L 60 95 M 40 0 L 40 95 M 0 95 L 100 95 M 10 12 L 30 12 L 30 26 L 10 26 Z M 4 4 L 16 4 L 16 7 L 4 7 Z M 34 40 L 37 40 L 37 56 L 34 56 Z M 4 70 L 36 70 L 36 72 L 4 72 Z M 4 75 L 36 75 L 36 77 L 4 77 Z M 4 80 L 36 80 L 36 82 L 4 82 Z M 4 85 L 36 85 L 36 87 L 4 87 Z M 4 90 L 36 90 L 36 92 L 4 92 Z",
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
    "id": "networks/ups-small",
    "label": "UPS Small",
    "category": "Jaringan",
    "width": 70,
    "height": 100,
    "background": "",
    "foreground": "M 0 0 L 70 0 L 70 100 L 0 100 Z M 5 0 L 5 100 M 65 0 L 65 100 M 65 15 L 5 15 M 27 30 A 12 12 0 1 0 43 30 M 35 25 L 35 40 M 12 63 L 16 63 L 16 80 A 3 3 0 1 0 22 80 L 22 63 L 26 63 L 26 80 A 7 7 0 0 1 12 80 Z M 28 63 L 35 63 A 7 7 0 0 1 35 77 L 32 77 L 32 87 L 28 87 Z M 32 73 L 35 73 A 3 3 0 1 0 35 67 L 32 67 Z M 43 87 L 50 87 A 7 7 0 0 0 50 73 A 3 3 0 0 1 50 67 L 56 67 L 56 63 L 50 63 A 7 7 0 0 0 50 77 A 3 3 0 0 1 50 83 L 43 83 Z",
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
    "id": "networks/usb-stick",
    "label": "USB Stick",
    "category": "Jaringan",
    "width": 42.5,
    "height": 98.51,
    "background": "",
    "foreground": "M 42.5 32.5 L 42.5 86 A 13 13 0 0 1 29.5 98.5 L 11.5 98.5 A 13 13 0 0 1 0 86 L 0 32.5 Z M 36.5 51 L 27 51 L 27 60 L 29.5 60 A 3.5 3.5 0 0 1 28 63 L 23.5 65.5 L 23.5 47.5 L 27.5 47.5 L 21 38 L 14 47.5 L 18.5 47.5 L 18.5 71 L 14.5 68.5 A 4 4 0 0 1 12.5 65 L 12.5 61.5 A 4.4 4.4 0 1 0 8 61.5 L 8 66.5 A 8 8 0 0 0 11.5 72.5 L 18.5 77 L 18.5 79.5 A 6.7 6.7 0 1 0 23.5 79.5 L 23.5 70.5 L 29 68 A 8 8 0 0 0 34 62.5 L 34 60 L 36.5 60 Z M 9 29.5 A 3.5 3.5 0 0 1 6 26 L 6 2.5 A 3.5 3.5 0 0 1 9 0 L 33 0 A 3.5 3.5 0 0 1 36 3.5 L 36 26.5 A 3.5 3.5 0 0 1 33 29.5 Z M 16.5 23.5 L 16.5 17 L 10.5 17 L 10.5 23.5 Z M 25.5 23.5 L 31.5 23.5 L 31.5 17 L 25.5 17 Z",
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
        "x": 0.15,
        "y": 0.01
      },
      {
        "name": "SW",
        "x": 0.08,
        "y": 0.96
      },
      {
        "name": "NE",
        "x": 0.84,
        "y": 0.01
      },
      {
        "name": "SE",
        "x": 0.92,
        "y": 0.96
      }
    ]
  },
  {
    "id": "networks/users",
    "label": "Users",
    "category": "Jaringan",
    "width": 88.5,
    "height": 99.25,
    "background": "",
    "foreground": "M 17.75 0.25 A 13.31 13.31 0 0 1 31.06 13.56 A 13.31 13.31 0 0 1 17.75 26.88 A 13.31 13.31 0 0 1 4.44 13.56 A 14.8 14.8 0 0 1 17.75 0.25 Z M 26.62 31.31 A 8.88 8.88 0 0 1 35.5 40.19 L 35.5 53.5 A 8.88 8.88 0 0 1 26.62 62.38 L 26.62 84.56 A 4.44 4.44 0 0 1 22.19 89 L 13.31 89 A 4.44 4.44 0 0 1 8.88 84.56 L 8.88 62.38 A 8.88 8.88 0 0 1 0 53.5 L 0 40.19 A 9.64 9.64 0 0 1 8.88 31.31 Z M 70.75 0 A 13.31 13.31 0 0 1 84.06 13.31 A 13.31 13.31 0 0 1 70.75 26.62 A 13.31 13.31 0 0 1 57.44 13.31 A 14.8 14.8 0 0 1 70.75 0 Z M 79.62 31.06 A 8.88 8.88 0 0 1 88.5 39.94 L 88.5 53.25 A 8.88 8.88 0 0 1 79.62 62.12 L 79.62 84.31 A 4.44 4.44 0 0 1 75.19 88.75 L 66.31 88.75 A 4.44 4.44 0 0 1 61.88 84.31 L 61.88 62.12 A 8.88 8.88 0 0 1 53 53.25 L 53 39.94 A 9.64 9.64 0 0 1 61.88 31.06 Z M 44.25 10.5 A 13.31 13.31 0 0 1 57.56 23.81 A 13.31 13.31 0 0 1 44.25 37.12 A 13.31 13.31 0 0 1 30.94 23.81 A 14.8 14.8 0 0 1 44.25 10.5 Z M 53.12 41.56 A 8.88 8.88 0 0 1 62 50.44 L 62 63.75 A 8.88 8.88 0 0 1 53.12 72.62 L 53.12 94.81 A 4.44 4.44 0 0 1 48.69 99.25 L 39.81 99.25 A 4.44 4.44 0 0 1 35.38 94.81 L 35.38 72.62 A 8.88 8.88 0 0 1 26.5 63.75 L 26.5 50.44 A 9.64 9.64 0 0 1 35.38 41.56 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.1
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
        "x": 0.09,
        "y": 0.05
      },
      {
        "name": "SW",
        "x": 0.11,
        "y": 0.88
      },
      {
        "name": "NE",
        "x": 0.91,
        "y": 0.05
      },
      {
        "name": "SE",
        "x": 0.89,
        "y": 0.88
      }
    ]
  },
  {
    "id": "networks/user-female",
    "label": "User Female",
    "category": "Jaringan",
    "width": 41.05,
    "height": 100,
    "background": "",
    "foreground": "M 20.53 0 A 15 15 0 0 1 35.53 15 A 30 30 0 0 0 35.53 30 A 40 40 0 0 1 5.53 30 A 30 30 0 0 0 5.53 15 A 15 15 0 0 1 20.53 0 Z M 30.53 35 A 10 10 0 0 1 40.53 45 L 40.53 60 A 10 10 0 0 1 35.53 70 L 40.53 80 L 30.53 80 L 30.53 95 A 5 5 0 0 1 25.53 100 L 15.53 100 A 5 5 0 0 1 10.53 95 L 10.53 80 L 0.53 80 L 5.53 70 A 10 10 0 0 1 0.53 60 L 0.53 45 A 10 10 0 0 1 10.53 35 L 12.53 35 A 8 8 0 0 0 28.53 35 Z",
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
        "x": 0.01,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.99,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.18,
        "y": 0.07
      },
      {
        "name": "SW",
        "x": 0.02,
        "y": 0.8
      },
      {
        "name": "NE",
        "x": 0.82,
        "y": 0.07
      },
      {
        "name": "SE",
        "x": 0.98,
        "y": 0.8
      }
    ]
  },
  {
    "id": "networks/user-male",
    "label": "User Male",
    "category": "Jaringan",
    "width": 40,
    "height": 100,
    "background": "",
    "foreground": "M 20 0 A 15 15 0 0 1 35 15 A 15 15 0 0 1 20 30 A 15 15 0 0 1 5 15 A 15 15 0 0 1 20 0 Z M 30 35 A 10 10 0 0 1 40 45 L 40 60 A 10 10 0 0 1 30 70 L 30 95 A 5 5 0 0 1 25 100 L 15 100 A 5 5 0 0 1 10 95 L 10 70 A 10 10 0 0 1 0 60 L 0 45 A 10 10 0 0 1 10 35 Z",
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
        "x": 0.18,
        "y": 0.07
      },
      {
        "name": "NE",
        "x": 0.82,
        "y": 0.07
      }
    ]
  },
  {
    "id": "networks/video-projector",
    "label": "Video Projector",
    "category": "Jaringan",
    "width": 100,
    "height": 34,
    "background": "",
    "foreground": "M 12.5 5 L 87.5 5 A 12.5 12.5 0 0 1 100 17.5 L 100 17.5 A 12.5 12.5 0 0 1 87.5 30 L 12.5 30 A 12.5 12.5 0 0 1 0 17.5 L 0 17.5 A 12.5 12.5 0 0 1 12.5 5 Z M 54 16 A 16 16 0 1 0 86 16 A 16 16 0 1 0 54 16 Z M 7 30 L 15 30 L 15 34 L 7 34 Z M 85 30 L 93 30 L 93 34 L 85 34 Z M 90 18 A 2 2 0 1 0 94 18 A 2 2 0 1 0 90 18 Z M 8 8.5 L 48 8.5 L 48 11.5 L 8 11.5 Z M 90 11 A 2 2 0 1 0 94 11 A 2 2 0 1 0 90 11 Z M 8 13.5 L 48 13.5 L 48 16.5 L 8 16.5 Z M 8 18.5 L 48 18.5 L 48 21.5 L 8 21.5 Z M 8 23.5 L 48 23.5 L 48 26.5 L 8 26.5 Z M 57 16 A 13 13 0 1 0 83 16 A 13 13 0 1 0 57 16 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.15
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.89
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
        "x": 0.03,
        "y": 0.18
      },
      {
        "name": "SW",
        "x": 0.07,
        "y": 1
      },
      {
        "name": "NE",
        "x": 0.97,
        "y": 0.18
      },
      {
        "name": "SE",
        "x": 0.93,
        "y": 1
      }
    ]
  },
  {
    "id": "networks/video-projector-screen",
    "label": "Video Projector Screen",
    "category": "Jaringan",
    "width": 80,
    "height": 100,
    "background": "",
    "foreground": "M 2 8 L 78 8 L 78 58 L 2 58 Z M 0 8 L 80 8 L 80 11 L 0 11 Z M 0 55 L 80 55 L 80 58 L 0 58 Z M 40 0 L 40 8 M 40 2 L 25 8 M 40 2 L 55 8 M 40 58 L 40 100 M 40 85 L 20 100 M 40 85 L 60 100",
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
        "y": 0.56
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.56
      },
      {
        "name": "NW",
        "x": 0,
        "y": 0.08
      },
      {
        "name": "SW",
        "x": 0.25,
        "y": 1
      },
      {
        "name": "NE",
        "x": 1,
        "y": 0.08
      },
      {
        "name": "SE",
        "x": 0.75,
        "y": 1
      }
    ]
  },
  {
    "id": "networks/virtual-pc",
    "label": "Virtual PC",
    "category": "Jaringan",
    "width": 116,
    "height": 86,
    "background": "",
    "foreground": "M 14.67 8 L 31.33 8 A 6.67 6.67 0 0 1 38 14.67 L 38 61.33 A 6.67 6.67 0 0 1 31.33 68 L 14.67 68 A 6.67 6.67 0 0 1 8 61.33 L 8 14.67 A 6.67 6.67 0 0 1 14.67 8 Z M 8 18 L 38 18 M 8 38 L 38 38 M 28 13 L 108 13 L 108 58 L 28 58 Z M 58 58 L 78 58 L 78 68 L 58 68 Z M 43 67 L 93 67 L 103 78 L 33 78 Z M 57 75.5 L 75 75.5 M 44 72.5 L 83 72.5 M 46 69.5 L 82 69.5 M 85 69.5 L 92 69.5 M 87 72.5 L 94 72.5 M 89 75.5 L 96 75.5 M 31 16 L 104 16 L 104 55 L 31 55 Z M 11 43 A 2 2 0 1 0 15 43 A 2 2 0 1 0 11 43 Z M 5.81 0 L 110.19 0 A 5.81 5.81 0 0 1 116 5.81 L 116 80.19 A 5.81 5.81 0 0 1 110.19 86 L 5.81 86 A 5.81 5.81 0 0 1 0 80.19 L 0 5.81 A 5.81 5.81 0 0 1 5.81 0 Z",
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
        "x": 0.01,
        "y": 0.01
      },
      {
        "name": "SW",
        "x": 0.01,
        "y": 0.99
      },
      {
        "name": "NE",
        "x": 0.99,
        "y": 0.01
      },
      {
        "name": "SE",
        "x": 0.99,
        "y": 0.99
      }
    ]
  },
  {
    "id": "networks/virtual-server",
    "label": "Virtual Server",
    "category": "Jaringan",
    "width": 110,
    "height": 120,
    "background": "",
    "foreground": "M 17.5 95 L 92.5 95 A 7.5 7.5 0 0 1 100 102.5 L 100 102.5 A 7.5 7.5 0 0 1 92.5 110 L 17.5 110 A 7.5 7.5 0 0 1 10 102.5 L 10 102.5 A 7.5 7.5 0 0 1 17.5 95 Z M 17.5 77.5 L 92.5 77.5 A 7.5 7.5 0 0 1 100 85 L 100 85 A 7.5 7.5 0 0 1 92.5 92.5 L 17.5 92.5 A 7.5 7.5 0 0 1 10 85 L 10 85 A 7.5 7.5 0 0 1 17.5 77.5 Z M 17.5 60 L 92.5 60 A 7.5 7.5 0 0 1 100 67.5 L 100 67.5 A 7.5 7.5 0 0 1 92.5 75 L 17.5 75 A 7.5 7.5 0 0 1 10 67.5 L 10 67.5 A 7.5 7.5 0 0 1 17.5 60 Z M 17.5 42.5 L 92.5 42.5 A 7.5 7.5 0 0 1 100 50 L 100 50 A 7.5 7.5 0 0 1 92.5 57.5 L 17.5 57.5 A 7.5 7.5 0 0 1 10 50 L 10 50 A 7.5 7.5 0 0 1 17.5 42.5 Z M 17.5 25 L 92.5 25 A 7.5 7.5 0 0 1 100 32.5 L 100 32.5 A 7.5 7.5 0 0 1 92.5 40 L 17.5 40 A 7.5 7.5 0 0 1 10 32.5 L 10 32.5 A 7.5 7.5 0 0 1 17.5 25 Z M 14 23 L 35 10 L 75 10 L 96 23 Z M 88 102.5 A 4 4 0 1 0 96 102.5 A 4 4 0 1 0 88 102.5 Z M 88 85 A 4 4 0 1 0 96 85 A 4 4 0 1 0 88 85 Z M 88 67.5 A 4 4 0 1 0 96 67.5 A 4 4 0 1 0 88 67.5 Z M 88 50 A 4 4 0 1 0 96 50 A 4 4 0 1 0 88 50 Z M 88 32.5 A 4 4 0 1 0 96 32.5 A 4 4 0 1 0 88 32.5 Z M 15 108 L 20 97 L 25 97 L 20 108 Z M 25 108 L 30 97 L 35 97 L 30 108 Z M 35 108 L 40 97 L 45 97 L 40 108 Z M 45 108 L 50 97 L 55 97 L 50 108 Z M 55 108 L 60 97 L 65 97 L 60 108 Z M 65 108 L 70 97 L 75 97 L 70 108 Z M 15 90.5 L 20 79.5 L 25 79.5 L 20 90.5 Z M 25 90.5 L 30 79.5 L 35 79.5 L 30 90.5 Z M 35 90.5 L 40 79.5 L 45 79.5 L 40 90.5 Z M 45 90.5 L 50 79.5 L 55 79.5 L 50 90.5 Z M 55 90.5 L 60 79.5 L 65 79.5 L 60 90.5 Z M 65 90.5 L 70 79.5 L 75 79.5 L 70 90.5 Z M 15 73 L 20 62 L 25 62 L 20 73 Z M 25 73 L 30 62 L 35 62 L 30 73 Z M 35 73 L 39.5 62 L 44.5 62 L 39.5 73 Z M 45 73 L 50 62 L 55 62 L 50 73 Z M 55 73 L 60 62 L 65 62 L 60 73 Z M 65 73 L 70 62 L 75 62 L 70 73 Z M 15 55.5 L 20 44.5 L 25 44.5 L 20 55.5 Z M 25 55.5 L 30 44.5 L 35 44.5 L 30 55.5 Z M 35 55.5 L 40 44.5 L 45 44.5 L 40 55.5 Z M 45 55.5 L 50 44.5 L 55 44.5 L 50 55.5 Z M 55 55.5 L 60 44.5 L 65 44.5 L 60 55.5 Z M 65 55.5 L 70 44.5 L 75 44.5 L 70 55.5 Z M 15 38 L 20 27 L 25 27 L 20 38 Z M 25 38 L 30 27 L 35 27 L 30 38 Z M 35 38 L 40 27 L 45 27 L 40 38 Z M 45 38 L 50 27 L 55 27 L 50 38 Z M 55 38 L 60 27 L 65 27 L 60 38 Z M 65 38 L 70 27 L 75 27 L 70 38 Z M 4.55 0 L 105.45 0 A 4.55 4.55 0 0 1 110 4.55 L 110 115.45 A 4.55 4.55 0 0 1 105.45 120 L 4.55 120 A 4.55 4.55 0 0 1 0 115.45 L 0 4.55 A 4.55 4.55 0 0 1 4.55 0 Z",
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
        "x": 0.01,
        "y": 0.01
      },
      {
        "name": "SW",
        "x": 0.01,
        "y": 0.99
      },
      {
        "name": "NE",
        "x": 0.99,
        "y": 0.01
      },
      {
        "name": "SE",
        "x": 0.99,
        "y": 0.99
      }
    ]
  },
  {
    "id": "networks/virus",
    "label": "Virus",
    "category": "Jaringan",
    "width": 106.43,
    "height": 97.95,
    "background": "",
    "foreground": "M 54.79 0 C 65.67 0.87 74.24 10.07 74.24 21.26 C 74.24 32.66 65.35 41.95 54.18 42.53 L 54.18 46.9 C 57.23 47.39 59.56 50.05 59.56 53.26 C 59.56 54.04 59.42 54.8 59.16 55.49 L 63.12 57.8 C 69.24 48.48 81.58 45.44 91.31 51.1 C 101.02 56.75 104.6 69.01 99.71 78.99 C 106.43 65.81 101.76 49.48 88.89 41.99 C 85.67 40.12 82.24 38.98 78.77 38.5 C 80.1 35.24 80.83 31.66 80.83 27.92 C 80.85 13.06 69.32 0.89 54.79 0 L 54.79 0 Z M 51.25 0.02 C 36.79 0.98 25.34 13.12 25.34 27.93 C 25.34 31.57 26.03 35.05 27.29 38.24 C 23.92 38.74 20.59 39.87 17.47 41.69 C 4.69 49.12 0 65.28 6.52 78.41 C 1.81 68.47 5.42 56.38 15.04 50.78 C 24.83 45.08 37.26 48.2 43.34 57.66 L 47.16 55.44 C 46.92 54.76 46.8 54.03 46.8 53.27 C 46.8 50.2 48.94 47.63 51.79 46.99 L 51.79 42.53 C 40.73 41.85 31.95 32.59 31.95 21.27 C 31.95 10.12 40.44 0.96 51.25 0.02 L 51.25 0.02 Z M 52.48 26.8 C 46.9 26.93 41.75 28.85 37.52 31.96 C 37.86 32.46 38.22 32.95 38.6 33.42 C 38.98 33.89 39.39 34.34 39.81 34.76 C 40.23 35.18 40.68 35.6 41.14 35.98 C 41.48 36.26 41.85 36.52 42.21 36.78 C 45.33 34.71 49.06 33.5 53.09 33.5 C 57.11 33.5 60.84 34.71 63.96 36.78 C 64.32 36.52 64.69 36.27 65.03 35.98 C 65.49 35.59 65.94 35.19 66.36 34.76 C 66.78 34.33 67.19 33.88 67.57 33.42 C 67.95 32.95 68.32 32.46 68.65 31.96 C 64.27 28.73 58.9 26.8 53.09 26.8 C 52.95 26.8 52.81 26.8 52.68 26.8 C 52.62 26.8 52.55 26.8 52.48 26.8 L 52.48 26.8 Z M 27.03 50.3 C 26.44 55.74 27.47 61.39 30.38 66.47 C 33.29 71.55 37.63 75.28 42.6 77.48 C 42.87 76.93 43.1 76.37 43.31 75.8 C 43.52 75.23 43.7 74.66 43.86 74.07 C 44.02 73.48 44.15 72.89 44.25 72.29 C 44.32 71.85 44.36 71.41 44.4 70.96 C 41.07 69.27 38.16 66.61 36.15 63.1 C 34.13 59.6 33.31 55.74 33.52 51.98 C 33.12 51.79 32.71 51.61 32.3 51.45 C 31.74 51.24 31.17 51.05 30.59 50.9 C 30.01 50.74 29.42 50.62 28.83 50.52 C 28.23 50.42 27.63 50.34 27.03 50.3 L 27.03 50.3 Z M 79.34 50.62 C 78.74 50.66 78.14 50.74 77.55 50.84 C 76.96 50.94 76.37 51.07 75.79 51.22 C 75.21 51.38 74.63 51.56 74.07 51.77 C 73.66 51.93 73.26 52.12 72.85 52.31 C 73.07 56.06 72.24 59.93 70.22 63.44 C 68.21 66.95 65.3 69.6 61.97 71.29 C 62.01 71.73 62.05 72.18 62.13 72.62 C 62.23 73.22 62.36 73.81 62.51 74.4 C 62.67 74.98 62.85 75.57 63.06 76.13 C 63.27 76.7 63.5 77.26 63.77 77.8 C 68.73 75.59 73.08 71.87 75.98 66.79 C 78.9 61.72 79.93 56.05 79.34 50.62 L 79.34 50.62 Z M 48.38 57.49 L 44.53 59.74 C 49.47 69.74 45.92 82.04 36.19 87.7 C 26.51 93.34 14.23 90.37 8.08 81.16 C 16.06 93.56 32.38 97.62 45.22 90.15 C 48.33 88.34 50.95 86.01 53.06 83.33 C 55.21 86.14 57.92 88.58 61.16 90.47 C 74.01 97.95 90.35 93.87 98.32 81.45 C 92.18 90.7 79.88 93.69 70.18 88.05 C 60.39 82.35 56.85 69.94 61.94 59.9 L 57.94 57.57 C 56.77 58.87 55.07 59.7 53.19 59.7 C 51.27 59.7 49.55 58.84 48.38 57.49 L 48.38 57.49 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.85
      },
      {
        "name": "W",
        "x": 0.085,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.915,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.265,
        "y": 0.15
      },
      {
        "name": "SW",
        "x": 0.135,
        "y": 0.9
      },
      {
        "name": "NE",
        "x": 0.73,
        "y": 0.15
      },
      {
        "name": "SE",
        "x": 0.865,
        "y": 0.9
      }
    ]
  },
  {
    "id": "networks/web-server",
    "label": "Web Server",
    "category": "Jaringan",
    "width": 103,
    "height": 107,
    "background": "",
    "foreground": "M 7.5 85 L 82.5 85 A 7.5 7.5 0 0 1 90 92.5 L 90 92.5 A 7.5 7.5 0 0 1 82.5 100 L 7.5 100 A 7.5 7.5 0 0 1 0 92.5 L 0 92.5 A 7.5 7.5 0 0 1 7.5 85 Z M 7.5 67.5 L 82.5 67.5 A 7.5 7.5 0 0 1 90 75 L 90 75 A 7.5 7.5 0 0 1 82.5 82.5 L 7.5 82.5 A 7.5 7.5 0 0 1 0 75 L 0 75 A 7.5 7.5 0 0 1 7.5 67.5 Z M 7.5 50 L 82.5 50 A 7.5 7.5 0 0 1 90 57.5 L 90 57.5 A 7.5 7.5 0 0 1 82.5 65 L 7.5 65 A 7.5 7.5 0 0 1 0 57.5 L 0 57.5 A 7.5 7.5 0 0 1 7.5 50 Z M 7.5 32.5 L 82.5 32.5 A 7.5 7.5 0 0 1 90 40 L 90 40 A 7.5 7.5 0 0 1 82.5 47.5 L 7.5 47.5 A 7.5 7.5 0 0 1 0 40 L 0 40 A 7.5 7.5 0 0 1 7.5 32.5 Z M 7.5 15 L 82.5 15 A 7.5 7.5 0 0 1 90 22.5 L 90 22.5 A 7.5 7.5 0 0 1 82.5 30 L 7.5 30 A 7.5 7.5 0 0 1 0 22.5 L 0 22.5 A 7.5 7.5 0 0 1 7.5 15 Z M 4 13 L 25 0 L 65 0 L 86 13 Z M 78 92.5 A 4 4 0 1 0 86 92.5 A 4 4 0 1 0 78 92.5 Z M 77.67 75 A 4 4 0 1 0 85.67 75 A 4 4 0 1 0 77.67 75 Z M 78 57.5 A 4 4 0 1 0 86 57.5 A 4 4 0 1 0 78 57.5 Z M 78 40 A 4 4 0 1 0 86 40 A 4 4 0 1 0 78 40 Z M 78 22.5 A 4 4 0 1 0 86 22.5 A 4 4 0 1 0 78 22.5 Z M 5 98 L 10 87 L 15 87 L 10 98 Z M 15 98 L 20 87 L 25 87 L 20 98 Z M 25 98 L 30 87 L 35 87 L 30 98 Z M 35 98 L 40 87 L 45 87 L 40 98 Z M 45 98 L 50 87 L 55 87 L 50 98 Z M 55 98 L 60 87 L 65 87 L 60 98 Z M 5 80.5 L 10 69.5 L 15 69.5 L 10 80.5 Z M 15 80.5 L 20 69.5 L 25 69.5 L 20 80.5 Z M 25 80.5 L 30 69.5 L 35 69.5 L 30 80.5 Z M 35 80.5 L 40 69.5 L 45 69.5 L 40 80.5 Z M 45 80.5 L 50 69.5 L 55 69.5 L 50 80.5 Z M 55 80.5 L 60 69.5 L 65 69.5 L 60 80.5 Z M 5 63 L 10 52 L 15 52 L 10 63 Z M 15 63 L 20 52 L 25 52 L 20 63 Z M 25 63 L 29.5 52 L 34.5 52 L 29.5 63 Z M 35 63 L 40 52 L 45 52 L 40 63 Z M 45 63 L 50 52 L 55 52 L 50 63 Z M 55 63 L 60 52 L 65 52 L 60 63 Z M 5 45.5 L 10 34.5 L 15 34.5 L 10 45.5 Z M 15 45.5 L 20 34.5 L 25 34.5 L 20 45.5 Z M 25 45.5 L 30 34.5 L 35 34.5 L 30 45.5 Z M 35 45.5 L 40 34.5 L 45 34.5 L 40 45.5 Z M 45 45.5 L 50 34.5 L 55 34.5 L 50 45.5 Z M 55 45.5 L 60 34.5 L 65 34.5 L 60 45.5 Z M 5 28 L 10 17 L 15 17 L 10 28 Z M 15 28 L 20 17 L 25 17 L 20 28 Z M 25 28 L 30 17 L 35 17 L 30 28 Z M 35 28 L 40 17 L 45 17 L 40 28 Z M 45 28 L 50 17 L 55 17 L 50 28 Z M 55 28 L 60 17 L 65 17 L 60 28 Z M 0 0 L 0 0 L 0 0 L 0 0 Z M 67 89 A 18 18 0 1 0 103 89 A 18 18 0 1 0 67 89 Z M 85 71 L 85 107 M 67.4 89 L 103 88.8 M 85 71 A 25 25 0 0 1 85 106 M 85 71 A 25 25 0 0 0 85 106 M 85 71 A 18 18 0 0 1 85 106 M 85 71 A 18 18 0 0 0 85 106 M 69.5 80 L 100.5 80 M 69.4 99 L 100.2 99.2",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.94
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.88,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0,
        "y": 0.14
      },
      {
        "name": "SW",
        "x": 0,
        "y": 0.93
      },
      {
        "name": "NE",
        "x": 0.87,
        "y": 0.14
      },
      {
        "name": "SE",
        "x": 0.95,
        "y": 0.95
      }
    ]
  },
  {
    "id": "networks/wireless-hub",
    "label": "Wireless Hub",
    "category": "Jaringan",
    "width": 100,
    "height": 85.6,
    "background": "",
    "foreground": "M 12.5 56.6 L 87.5 56.6 A 12.5 12.5 0 0 1 100 69.1 L 100 69.1 A 12.5 12.5 0 0 1 87.5 81.6 L 12.5 81.6 A 12.5 12.5 0 0 1 0 69.1 L 0 69.1 A 12.5 12.5 0 0 1 12.5 56.6 Z M 10 81.6 L 90 81.6 L 90 85.6 L 10 85.6 Z M 67 56.6 L 67.5 11.6 A 1.5 1.5 0 0 1 70 11.6 L 70.5 56.6 Z M 80 69.1 A 8 8 0 1 0 96 69.1 A 8 8 0 1 0 80 69.1 Z M 73 61.6 A 2 2 0 1 0 77 61.6 A 2 2 0 1 0 73 61.6 Z M 73 76.6 A 2 2 0 1 0 77 76.6 A 2 2 0 1 0 73 76.6 Z M 73 69.1 A 2 2 0 1 0 77 69.1 A 2 2 0 1 0 73 69.1 Z M 63.5 73.6 A 2 2 0 1 0 67.5 73.6 A 2 2 0 1 0 63.5 73.6 Z M 55 73.6 A 2 2 0 1 0 59 73.6 A 2 2 0 1 0 55 73.6 Z M 46.5 73.6 A 2 2 0 1 0 50.5 73.6 A 2 2 0 1 0 46.5 73.6 Z M 38 73.6 A 2 2 0 1 0 42 73.6 A 2 2 0 1 0 38 73.6 Z M 29.5 73.6 A 2 2 0 1 0 33.5 73.6 A 2 2 0 1 0 29.5 73.6 Z M 21 73.6 A 2 2 0 1 0 25 73.6 A 2 2 0 1 0 21 73.6 Z M 12.5 73.6 A 2 2 0 1 0 16.5 73.6 A 2 2 0 1 0 12.5 73.6 Z M 4 73.6 A 2 2 0 1 0 8 73.6 A 2 2 0 1 0 4 73.6 Z M 3 63.6 L 9 63.6 L 9 66.6 L 7 66.6 L 7 67.6 L 5 67.6 L 5 66.6 L 3 66.6 Z M 11.5 63.6 L 17.5 63.6 L 17.5 66.6 L 15.5 66.6 L 15.5 67.6 L 13.5 67.6 L 13.5 66.6 L 11.5 66.6 Z M 20 63.6 L 26 63.6 L 26 66.6 L 24 66.6 L 24 67.6 L 22 67.6 L 22 66.6 L 20 66.6 Z M 28.5 63.6 L 34.5 63.6 L 34.5 66.6 L 32.5 66.6 L 32.5 67.6 L 30.5 67.6 L 30.5 66.6 L 28.5 66.6 Z M 37 63.6 L 43 63.6 L 43 66.6 L 41 66.6 L 41 67.6 L 39 67.6 L 39 66.6 L 37 66.6 Z M 45.5 63.6 L 51.5 63.6 L 51.5 66.6 L 49.5 66.6 L 49.5 67.6 L 47.5 67.6 L 47.5 66.6 L 45.5 66.6 Z M 54 63.6 L 60 63.6 L 60 66.6 L 58 66.6 L 58 67.6 L 56 67.6 L 56 66.6 L 54 66.6 Z M 62.5 63.6 L 68.5 63.6 L 68.5 66.6 L 66.5 66.6 L 66.5 67.6 L 64.5 67.6 L 64.5 66.6 L 62.5 66.6 Z M 0 0 L 0 0 L 0 0 L 0 0 Z M 90 67.1 L 92 69.1 L 90 71.1 M 83 69.1 L 92 69.1 M 73.8 5.9 A 10 10 0 0 1 73.8 16.9 L 72.3 15.9 A 8 8 0 0 0 72.3 7.3 Z M 77.8 2.9 A 14 14 0 0 1 77.8 20.2 L 76.3 19 A 12 12 0 0 0 76.3 4.2 Z M 81.8 0 A 17 17 0 0 1 81.8 23.1 L 80.3 21.9 A 15 15 0 0 0 80.3 1.2 Z M 63.8 5.9 A 10 10 0 0 0 63.8 16.9 L 65.3 15.9 A 8 8 0 0 1 65.3 7.3 Z M 59.8 2.9 A 14 14 0 0 0 59.8 20.3 L 61.3 18.9 A 12 12 0 0 1 61.3 4.3 Z M 55.8 0.1 A 17 17 0 0 0 55.8 23.1 L 57.3 21.9 A 15 15 0 0 1 57.3 1.3 Z",
    "connections": [
      {
        "name": "N",
        "x": 0.55,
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
        "y": 0.7
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.7
      },
      {
        "name": "SW",
        "x": 0.02,
        "y": 0.94
      },
      {
        "name": "NE",
        "x": 0.82,
        "y": 0
      },
      {
        "name": "SE",
        "x": 0.98,
        "y": 0.94
      }
    ]
  },
  {
    "id": "networks/wireless-modem",
    "label": "Wireless Modem",
    "category": "Jaringan",
    "width": 100,
    "height": 85.6,
    "background": "",
    "foreground": "M 12.5 56.6 L 87.5 56.6 A 12.5 12.5 0 0 1 100 69.1 L 100 69.1 A 12.5 12.5 0 0 1 87.5 81.6 L 12.5 81.6 A 12.5 12.5 0 0 1 0 69.1 L 0 69.1 A 12.5 12.5 0 0 1 12.5 56.6 Z M 10 81.6 L 90 81.6 L 90 85.6 L 10 85.6 Z M 80 69.1 A 8 8 0 1 0 96 69.1 A 8 8 0 1 0 80 69.1 Z M 8 66.6 A 2 2 0 1 0 12 66.6 A 2 2 0 1 0 8 66.6 Z M 0 0 L 0 0 L 0 0 L 0 0 Z M 88 63.6 L 88 74.6 M 86 65.6 L 88 63.6 L 90 65.6 M 18 66.6 A 2 2 0 1 0 22 66.6 A 2 2 0 1 0 18 66.6 Z M 28 66.6 A 2 2 0 1 0 32 66.6 A 2 2 0 1 0 28 66.6 Z M 38 66.6 A 2 2 0 1 0 42 66.6 A 2 2 0 1 0 38 66.6 Z M 0 0 L 0 0 L 0 0 L 0 0 Z M 86 72.6 L 88 74.6 L 90 72.6 M 0 0 L 0 0 L 0 0 L 0 0 Z M 67 56.6 L 67.5 11.6 A 1.5 1.5 0 0 1 70 11.6 L 70.5 56.6 Z M 73.8 5.9 A 10 10 0 0 1 73.8 16.9 L 72.3 15.9 A 8 8 0 0 0 72.3 7.3 Z M 77.8 2.9 A 14 14 0 0 1 77.8 20.2 L 76.3 19 A 12 12 0 0 0 76.3 4.2 Z M 81.8 0 A 17 17 0 0 1 81.8 23.1 L 80.3 21.9 A 15 15 0 0 0 80.3 1.2 Z M 63.8 5.9 A 10 10 0 0 0 63.8 16.9 L 65.3 15.9 A 8 8 0 0 1 65.3 7.3 Z M 59.8 2.9 A 14 14 0 0 0 59.8 20.3 L 61.3 18.9 A 12 12 0 0 1 61.3 4.3 Z M 55.8 0.1 A 17 17 0 0 0 55.8 23.1 L 57.3 21.9 A 15 15 0 0 1 57.3 1.3 Z"
  },
  {
    "id": "bpmn/ad-hoc",
    "label": "Ad Hoc",
    "category": "BPMN",
    "width": 15,
    "height": 10.39,
    "background": "M 0 1.69 A 5 5 0 0 1 7.5 1.69 A 5 5 0 0 0 15 1.69 L 15 8.69 A 5 5 0 0 1 7.5 8.69 A 5 5 0 0 0 0 8.69 Z",
    "foreground": ""
  },
  {
    "id": "bpmn/business-rule-task",
    "label": "Business Rule Task",
    "category": "BPMN",
    "width": 100,
    "height": 65,
    "background": "M 0 0 L 100 0 L 100 65 L 0 65 Z",
    "foreground": "M 0 15 L 100 15 M 1 40 L 99.4 40 M 25 15 L 25 65"
  },
  {
    "id": "bpmn/cancel-end",
    "label": "Cancel End",
    "category": "BPMN",
    "width": 97,
    "height": 97,
    "background": "M 0 48.5 A 48.5 48.5 0 1 0 97 48.5 A 48.5 48.5 0 1 0 0 48.5 Z",
    "foreground": "M 23.5 23.5 L 73.5 73.5 M 73.5 23.5 L 23.5 73.5",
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
    "id": "bpmn/cancel-intermediate",
    "label": "Cancel Intermediate",
    "category": "BPMN",
    "width": 99,
    "height": 99,
    "background": "M 0 49.5 A 49.5 49.5 0 1 0 99 49.5 A 49.5 49.5 0 1 0 0 49.5 Z",
    "foreground": "M 3.5 49.5 A 46 46 0 1 0 95.5 49.5 A 46 46 0 1 0 3.5 49.5 Z M 24.5 24.5 L 74.5 74.5 M 74.5 24.5 L 24.5 74.5",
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
    "id": "bpmn/compensation",
    "label": "Compensation",
    "category": "BPMN",
    "width": 15,
    "height": 10,
    "background": "M 0 5 L 7.5 0 L 7.5 10 Z M 7.5 5 L 15 0 L 15 10 Z",
    "foreground": ""
  },
  {
    "id": "bpmn/compensation-end",
    "label": "Compensation End",
    "category": "BPMN",
    "width": 97,
    "height": 97,
    "background": "M 0 48.5 A 48.5 48.5 0 1 0 97 48.5 A 48.5 48.5 0 1 0 0 48.5 Z",
    "foreground": "M 0 0 L 0 0 L 0 0 L 0 0 Z M 26.5 48.5 L 48.5 33.5 L 48.5 63.5 Z M 48.5 48.5 L 70.5 33.5 L 70.5 63.5 Z",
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
    "id": "bpmn/compensation-intermediate",
    "label": "Compensation Intermediate",
    "category": "BPMN",
    "width": 99,
    "height": 99,
    "background": "M 0 49.5 A 49.5 49.5 0 1 0 99 49.5 A 49.5 49.5 0 1 0 0 49.5 Z",
    "foreground": "M 3.5 49.5 A 46 46 0 1 0 95.5 49.5 A 46 46 0 1 0 3.5 49.5 Z M 27.5 49.5 L 49.5 34.5 L 49.5 64.5 Z M 49.5 49.5 L 71.5 34.5 L 71.5 64.5 Z",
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
    "id": "bpmn/error-end",
    "label": "Error End",
    "category": "BPMN",
    "width": 97,
    "height": 97,
    "background": "M 0 48.5 A 48.5 48.5 0 1 0 97 48.5 A 48.5 48.5 0 1 0 0 48.5 Z",
    "foreground": "M 0 0 L 0 0 L 0 0 L 0 0 Z M 26.5 79.5 L 39.5 24.5 L 58.5 61.5 L 69.5 18.5",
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
    "id": "bpmn/error-intermediate",
    "label": "Error Intermediate",
    "category": "BPMN",
    "width": 99,
    "height": 99,
    "background": "M 0 49.5 A 49.5 49.5 0 1 0 99 49.5 A 49.5 49.5 0 1 0 0 49.5 Z",
    "foreground": "M 3.5 49.5 A 46 46 0 1 0 95.5 49.5 A 46 46 0 1 0 3.5 49.5 Z M 27.5 80.5 L 40.5 25.5 L 59.5 62.5 L 70.5 19.5",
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
    "id": "bpmn/gateway",
    "label": "Gateway",
    "category": "BPMN",
    "width": 99,
    "height": 99,
    "background": "M 49.5 0 L 99 49.5 L 49.5 99 L 0 49.5 Z",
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
    "id": "bpmn/gateway-and",
    "label": "Gateway AND",
    "category": "BPMN",
    "width": 99,
    "height": 99,
    "background": "M 49.5 0 L 99 49.5 L 49.5 99 L 0 49.5 Z",
    "foreground": "M 49.5 19.5 L 49.5 79.5 M 79.5 49.5 L 19.5 49.5",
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
    "id": "bpmn/gateway-complex",
    "label": "Gateway COMPLEX",
    "category": "BPMN",
    "width": 99,
    "height": 99,
    "background": "M 49.5 0 L 99 49.5 L 49.5 99 L 0 49.5 Z",
    "foreground": "M 79.5 49.5 L 19.5 49.5 M 49.5 19.5 L 49.5 79.5 M 28.5 28.5 L 70.5 70.5 M 70.5 28.5 L 28.5 70.5",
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
    "id": "bpmn/gateway-or",
    "label": "Gateway OR",
    "category": "BPMN",
    "width": 99,
    "height": 99,
    "background": "M 49.5 0 L 99 49.5 L 49.5 99 L 0 49.5 Z",
    "foreground": "M 24.5 49.5 A 25 25 0 1 0 74.5 49.5 A 25 25 0 1 0 24.5 49.5 Z",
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
    "id": "bpmn/gateway-xor-data",
    "label": "Gateway XOR (data)",
    "category": "BPMN",
    "width": 99,
    "height": 99,
    "background": "M 49.5 0 L 99 49.5 L 49.5 99 L 0 49.5 Z M 37.5 23.5 L 61.5 75.5 M 61.5 23.5 L 37.5 75.5",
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
    "id": "bpmn/gateway-xor-event",
    "label": "Gateway XOR (event)",
    "category": "BPMN",
    "width": 99,
    "height": 99,
    "background": "M 49.5 0 L 99 49.5 L 49.5 99 L 0 49.5 Z",
    "foreground": "M 24.6 49.5 A 24.9 24.9 0 1 0 74.4 49.5 A 24.9 24.9 0 1 0 24.6 49.5 Z M 26.4 49.5 A 23.1 23.1 0 1 0 72.6 49.5 A 23.1 23.1 0 1 0 26.4 49.5 Z M 49.5 37.1 L 60.2 55.7 L 38.8 55.7 Z M 49.5 61.9 L 59.5 43.3 L 38.5 43.3 Z",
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
    "id": "bpmn/general-end",
    "label": "General End",
    "category": "BPMN",
    "width": 97,
    "height": 97,
    "background": "M 0 48.5 A 48.5 48.5 0 1 0 97 48.5 A 48.5 48.5 0 1 0 0 48.5 Z",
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
    "id": "bpmn/general-intermediate",
    "label": "General Intermediate",
    "category": "BPMN",
    "width": 99,
    "height": 99,
    "background": "M 0 49.5 A 49.5 49.5 0 1 0 99 49.5 A 49.5 49.5 0 1 0 0 49.5 Z",
    "foreground": "M 3.5 49.5 A 46 46 0 1 0 95.5 49.5 A 46 46 0 1 0 3.5 49.5 Z",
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
    "id": "bpmn/general-start",
    "label": "General Start",
    "category": "BPMN",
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
    "id": "bpmn/link-end",
    "label": "Link End",
    "category": "BPMN",
    "width": 97,
    "height": 97,
    "background": "M 0 48.5 A 48.5 48.5 0 1 0 97 48.5 A 48.5 48.5 0 1 0 0 48.5 Z",
    "foreground": "M 0 0 L 0 0 L 0 0 L 0 0 Z M 25.5 57.5 L 25.5 39.5 L 54.5 39.5 L 54.5 31.5 L 71.5 48.5 L 54.5 65.5 L 54.5 57.5 Z",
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
    "id": "bpmn/link-intermediate",
    "label": "Link Intermediate",
    "category": "BPMN",
    "width": 99,
    "height": 99,
    "background": "M 0 49.5 A 49.5 49.5 0 1 0 99 49.5 A 49.5 49.5 0 1 0 0 49.5 Z",
    "foreground": "M 3.5 49.5 A 46 46 0 1 0 95.5 49.5 A 46 46 0 1 0 3.5 49.5 Z M 26.5 58.5 L 26.5 40.5 L 55.5 40.5 L 55.5 32.5 L 72.5 49.5 L 55.5 66.5 L 55.5 58.5 Z",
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
    "id": "bpmn/link-start",
    "label": "Link Start",
    "category": "BPMN",
    "width": 99,
    "height": 99,
    "background": "M 0 49.5 A 49.5 49.5 0 1 0 99 49.5 A 49.5 49.5 0 1 0 0 49.5 Z",
    "foreground": "M 26.5 58.5 L 26.5 40.5 L 55.5 40.5 L 55.5 32.5 L 72.5 49.5 L 55.5 66.5 L 55.5 58.5 Z",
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
    "id": "bpmn/loop",
    "label": "Loop",
    "category": "BPMN",
    "width": 22.49,
    "height": 21.62,
    "background": "M 5.5 19.08 A 10 10 0 1 1 10.5 21.08 M 5.5 14.08 L 5.5 19.08 L 0 17.58",
    "foreground": ""
  },
  {
    "id": "bpmn/loop-marker",
    "label": "Loop Marker",
    "category": "BPMN",
    "width": 15,
    "height": 10.39,
    "background": "M 0 1.69 A 5 5 0 0 1 7.5 1.69 A 5 5 0 0 0 15 1.69 L 15 8.69 A 5 5 0 0 1 7.5 8.69 A 5 5 0 0 0 0 8.69 Z Z",
    "foreground": ""
  },
  {
    "id": "bpmn/manual-task",
    "label": "Manual Task",
    "category": "BPMN",
    "width": 91.4,
    "height": 59.28,
    "background": "M 0 14 A 20 20 0 0 1 14 0 L 50 0 A 6 6 0 0 1 50 11 L 26 11 L 87 11 A 7 7 0 0 1 87 24 L 45 24 L 87 24 A 7 7 0 0 1 87 37 L 49 37 L 82 37 A 6 6 0 0 1 82 49 L 48 49 L 75 49 A 5 5 0 0 1 75 59 L 9 59 A 8 8 0 0 1 0 52 Z",
    "foreground": ""
  },
  {
    "id": "bpmn/message-end",
    "label": "Message End",
    "category": "BPMN",
    "width": 97,
    "height": 97,
    "background": "M 0 48.5 A 48.5 48.5 0 1 0 97 48.5 A 48.5 48.5 0 1 0 0 48.5 Z",
    "foreground": "M 0 0 L 0 0 L 0 0 L 0 0 Z M 13.5 28.5 L 83.5 28.5 L 83.5 68.5 L 13.5 68.5 Z M 13.5 28.5 L 48.5 48.5 L 83.5 28.5",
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
    "id": "bpmn/message-intermediate",
    "label": "Message Intermediate",
    "category": "BPMN",
    "width": 99,
    "height": 99,
    "background": "M 0 49.5 A 49.5 49.5 0 1 0 99 49.5 A 49.5 49.5 0 1 0 0 49.5 Z",
    "foreground": "M 3.5 49.5 A 46 46 0 1 0 95.5 49.5 A 46 46 0 1 0 3.5 49.5 Z M 14.5 29.5 L 84.5 29.5 L 84.5 69.5 L 14.5 69.5 Z M 14.5 29.5 L 49.5 49.5 L 84.5 29.5",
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
    "id": "bpmn/message-start",
    "label": "Message Start",
    "category": "BPMN",
    "width": 99,
    "height": 99,
    "background": "M 0 49.5 A 49.5 49.5 0 1 0 99 49.5 A 49.5 49.5 0 1 0 0 49.5 Z",
    "foreground": "M 14.5 29.5 L 84.5 29.5 L 84.5 69.5 L 14.5 69.5 Z M 14.5 29.5 L 49.5 49.5 L 84.5 29.5",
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
    "id": "bpmn/multiple-end",
    "label": "Multiple End",
    "category": "BPMN",
    "width": 97,
    "height": 97,
    "background": "M 0 48.5 A 48.5 48.5 0 1 0 97 48.5 A 48.5 48.5 0 1 0 0 48.5 Z",
    "foreground": "M 0 0 L 0 0 L 0 0 L 0 0 Z M 48.5 23.5 L 70.5 60.5 L 26.5 60.5 Z M 48.5 73.5 L 70.5 36.5 L 26.5 36.5 Z",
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
    "id": "bpmn/multiple-instances",
    "label": "Multiple Instances",
    "category": "BPMN",
    "width": 9,
    "height": 14,
    "background": "M 0 0 L 3 0 L 3 14 L 0 14 Z M 6 0 L 9 0 L 9 14 L 6 14 Z",
    "foreground": ""
  },
  {
    "id": "bpmn/multiple-intermediate",
    "label": "Multiple Intermediate",
    "category": "BPMN",
    "width": 99,
    "height": 99,
    "background": "M 0 49.5 A 49.5 49.5 0 1 0 99 49.5 A 49.5 49.5 0 1 0 0 49.5 Z",
    "foreground": "M 3.5 49.5 A 46 46 0 1 0 95.5 49.5 A 46 46 0 1 0 3.5 49.5 Z M 49.5 24.5 L 71.5 61.5 L 27.5 61.5 Z M 49.5 74.5 L 71.5 37.5 L 27.5 37.5 Z",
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
    "id": "bpmn/multiple-start",
    "label": "Multiple Start",
    "category": "BPMN",
    "width": 99,
    "height": 99,
    "background": "M 0 49.5 A 49.5 49.5 0 1 0 99 49.5 A 49.5 49.5 0 1 0 0 49.5 Z",
    "foreground": "M 49.5 24.5 L 71.5 61.5 L 27.5 61.5 Z M 49.5 74.5 L 71.5 37.5 L 27.5 37.5 Z",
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
    "id": "bpmn/rule-intermediate",
    "label": "Rule Intermediate",
    "category": "BPMN",
    "width": 99,
    "height": 99,
    "background": "M 0 49.5 A 49.5 49.5 0 1 0 99 49.5 A 49.5 49.5 0 1 0 0 49.5 Z",
    "foreground": "M 3.5 49.5 A 46 46 0 1 0 95.5 49.5 A 46 46 0 1 0 3.5 49.5 Z M 29.5 15.5 L 69.5 15.5 L 69.5 83.5 L 29.5 83.5 Z M 29.5 22.5 L 61.5 22.5 M 29.5 40.5 L 61.5 40.5 M 29.5 58.5 L 61.5 58.5 M 29.5 76.5 L 61.5 76.5",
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
    "id": "bpmn/rule-start",
    "label": "Rule Start",
    "category": "BPMN",
    "width": 99,
    "height": 99,
    "background": "M 0 49.5 A 49.5 49.5 0 1 0 99 49.5 A 49.5 49.5 0 1 0 0 49.5 Z",
    "foreground": "M 29.5 15.5 L 69.5 15.5 L 69.5 83.5 L 29.5 83.5 Z M 29.5 22.5 L 61.5 22.5 M 29.5 40.5 L 61.5 40.5 M 29.5 58.5 L 61.5 58.5 M 29.5 76.5 L 61.5 76.5",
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
    "id": "bpmn/script-task",
    "label": "Script Task",
    "category": "BPMN",
    "width": 73.4,
    "height": 100,
    "background": "M 61.7 0 A 40 40 0 0 0 61.7 50 A 40 40 0 0 1 61.7 100 L 11.7 100 A 40 40 0 0 0 11.7 50 A 40 40 0 0 1 11.7 0 Z",
    "foreground": "M 21.7 50 L 51.7 50 M 13.7 30 L 43.7 30 M 15.7 10 L 45.7 10 M 29.7 70 L 59.7 70 M 27.7 90 L 57.7 90"
  },
  {
    "id": "bpmn/service-task",
    "label": "Service Task",
    "category": "BPMN",
    "width": 90.9,
    "height": 93.3,
    "background": "M 2.06 24.62 L 10.17 30.95 L 9.29 37.73 L 0 41.42 L 2.95 54.24 L 13.41 52.92 L 17.39 58.52 L 13.56 67.66 L 24.47 74.44 L 30.81 66.33 L 37.88 67.21 L 41.57 76.5 L 54.24 73.55 L 53.06 62.94 L 58.52 58.52 L 67.21 63.09 L 74.58 51.88 L 66.03 45.25 L 66.92 38.62 L 76.5 34.93 L 73.7 22.26 L 62.64 23.44 L 58.81 18.42 L 62.79 8.7 L 51.74 2.21 L 44.81 10.47 L 38.03 9.43 L 33.75 0 L 21.52 3.24 L 22.7 13.56 L 18.13 17.54 L 8.7 13.56 Z M 24.8 39 A 12 12 0 1 1 51.8 39 A 12 12 0 0 1 24.8 39 Z",
    "foreground": "M 16.46 41.42 L 24.57 47.75 L 23.69 54.53 L 14.4 58.22 L 17.35 71.04 L 27.81 69.72 L 31.79 75.32 L 27.96 84.46 L 38.87 91.24 L 45.21 83.13 L 52.28 84.01 L 55.97 93.3 L 68.64 90.35 L 67.46 79.74 L 72.92 75.32 L 81.61 79.89 L 88.98 68.68 L 80.43 62.05 L 81.32 55.42 L 90.9 51.73 L 88.1 39.06 L 77.04 40.24 L 73.21 35.22 L 77.19 25.5 L 66.14 19.01 L 59.21 27.27 L 52.43 26.23 L 48.15 16.8 L 35.92 20.04 L 37.1 30.36 L 32.53 34.34 L 23.1 30.36 Z M 39.2 55.8 A 12 12 0 1 1 66.2 55.8 A 12 12 0 0 1 39.2 55.8 Z"
  },
  {
    "id": "bpmn/terminate",
    "label": "Terminate",
    "category": "BPMN",
    "width": 97,
    "height": 97,
    "background": "M 0 48.5 A 48.5 48.5 0 1 0 97 48.5 A 48.5 48.5 0 1 0 0 48.5 Z",
    "foreground": "M 27.5 48.5 A 21 21 0 1 0 69.5 48.5 A 21 21 0 1 0 27.5 48.5 Z",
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
    "id": "bpmn/timer-intermediate",
    "label": "Timer Intermediate",
    "category": "BPMN",
    "width": 99,
    "height": 99,
    "background": "M 0 49.5 A 49.5 49.5 0 1 0 99 49.5 A 49.5 49.5 0 1 0 0 49.5 Z",
    "foreground": "M 3.5 49.5 A 46 46 0 1 0 95.5 49.5 A 46 46 0 1 0 3.5 49.5 Z M 10.5 49.5 A 39 39 0 1 0 88.5 49.5 A 39 39 0 1 0 10.5 49.5 Z M 49.5 49.5 L 51.5 16 M 49.5 49.5 L 71.5 49.5 M 49.5 10.5 L 49.5 15.5 M 69 15.6 L 66.2 20.5 M 83.2 29.8 L 78.3 32.8 M 88.5 49.5 L 83.5 49.5 M 83.2 69.2 L 78.3 66.2 M 30 15.6 L 32.8 20.5 M 69 83.4 L 66.2 78.5 M 49.5 83.5 L 49.5 88.5 M 30 83.4 L 32.8 78.5 M 15.8 69.2 L 20.7 66.2 M 10.5 49.5 L 15.5 49.5 M 15.8 29.8 L 20.7 32.8",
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
    "id": "bpmn/timer-start",
    "label": "Timer Start",
    "category": "BPMN",
    "width": 99,
    "height": 99,
    "background": "M 0 49.5 A 49.5 49.5 0 1 0 99 49.5 A 49.5 49.5 0 1 0 0 49.5 Z",
    "foreground": "M 10.5 49.5 A 39 39 0 1 0 88.5 49.5 A 39 39 0 1 0 10.5 49.5 Z M 49.5 49.5 L 51.5 16 M 49.5 49.5 L 71.5 49.5 M 49.5 10.5 L 49.5 15.5 M 69 15.6 L 66.2 20.5 M 83.2 29.8 L 78.3 32.8 M 88.5 49.5 L 83.5 49.5 M 83.2 69.2 L 78.3 66.2 M 30 15.6 L 32.8 20.5 M 69 83.4 L 66.2 78.5 M 49.5 83.5 L 49.5 88.5 M 30 83.4 L 32.8 78.5 M 15.8 69.2 L 20.7 66.2 M 10.5 49.5 L 15.5 49.5 M 15.8 29.8 L 20.7 32.8",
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
    "id": "bpmn/user-task",
    "label": "User Task",
    "category": "BPMN",
    "width": 94,
    "height": 91.81,
    "background": "M 0 91.81 L 0 63.81 A 50 50 0 0 1 24 42.81 A 25 25 0 0 1 33 41.81 A 17 17 0 0 0 48 58.81 A 17 17 0 0 0 66 41.81 A 25 25 0 0 1 76.8 42.81 A 35 35 0 0 1 94 63.81 L 94 91.81 Z M 66 41.81 A 17 17 0 0 1 48 58.81 A 17 17 0 0 1 33 41.81 A 25 25 0 0 0 38 40.81 L 39 36.81 A 10 10 0 0 1 32 30.81 A 18 12 0 1 1 66 30.81 A 12 12 0 0 1 58 36.81 L 59 40.81 Z",
    "foreground": "M 16 75.81 L 16 90.81 M 75 75.81 L 75 90.81 M 32 30.81 A 15 15 0 0 1 29 13.81 A 22 22 0 0 1 48 0.81 A 22 22 0 0 1 70 13.81 A 15 15 0 0 1 66 30.81 A 15 15 0 0 0 64 21.81 A 15 15 0 0 0 50 20.81 A 15 15 0 0 0 35 21.81 A 15 15 0 0 0 32 30.81 Z"
  },
  {
    "id": "mockup-controls/horizontal-slidebar",
    "label": "Horizontal Slidebar",
    "category": "Mockup UI",
    "width": 219,
    "height": 23,
    "background": "",
    "foreground": "M 31 0 L 31 23 M 57 0 L 57 23 M 84 0 L 84 23 M 109 0.401 L 109 23 M 135 0 L 135 23 M 161 0 L 161 23 M 188 0 L 188 23 M 4.5 9 L 214.5 9 A 4.5 4.5 0 0 1 219 13.5 L 219 13.5 A 4.5 4.5 0 0 1 214.5 18 L 4.5 18 A 4.5 4.5 0 0 1 0 13.5 L 0 13.5 A 4.5 4.5 0 0 1 4.5 9 Z M 109 5 L 114 9 L 114 23 L 104 23 L 104 9 Z"
  },
  {
    "id": "mockup-controls/on-off-button-4",
    "label": "On-Off Button 4",
    "category": "Mockup UI",
    "width": 130,
    "height": 31,
    "background": "",
    "foreground": "M 5.993 0 L 124.007 0 A 5.993 5.993 0 0 1 130 5.993 L 130 25.006999999999998 A 5.993 5.993 0 0 1 124.007 31 L 5.993 31 A 5.993 5.993 0 0 1 0 25.006999999999998 L 0 5.993 A 5.993 5.993 0 0 1 5.993 0 Z M 72.147 0 L 122.853 0 A 7.147 7.147 0 0 1 130 7.147 L 130 23.853 A 7.147 7.147 0 0 1 122.853 31 L 72.147 31 A 7.147 7.147 0 0 1 65 23.853 L 65 7.147 A 7.147 7.147 0 0 1 72.147 0 Z",
    "textX": 0.25,
    "textY": 0.5
  },
  {
    "id": "mockup-controls/knob-1",
    "label": "Knob 1",
    "category": "Mockup UI",
    "width": 105,
    "height": 110,
    "background": "",
    "foreground": "M 52.5 52.83 L 19.33 74.17 M 53.5 52.67 L 17.67 34.5 M 52.33 52.83 L 87.17 73 M 53.17 53 L 87.5 34.17 M 52.5 52.5 L 52.5 14.5 M 18.5 53 A 34 34 0 1 0 86.5 53 A 34 34 0 1 0 18.5 53 Z M 24.46 41.09 L 51.55 54.55 A 2 2 -63.57 0 0 54.23 53.65 L 54.31 53.49 A 2 2 -63.57 0 0 53.41 50.81 L 26.32 37.35 A 2 2 -63.571 0 0 23.64 38.25 L 23.56 38.41 A 2 2 -63.57 0 0 24.46 41.09 Z M 17.5 53 A 35.25 35 0 1 0 88 53 A 35.25 35 0 1 0 17.5 53 Z",
    "textX": 0.5,
    "textY": 0.9091
  },
  {
    "id": "mockup-controls/knob-2",
    "label": "Knob 2",
    "category": "Mockup UI",
    "width": 104.69,
    "height": 110,
    "background": "",
    "foreground": "M 19.09 54.42 A 34 34 0 1 0 87.09 54.42 A 34 34 0 1 0 19.09 54.42 Z M 25.05 42.51 L 52.13 55.97 A 2 2 -63.57 0 0 54.82 55.07 L 54.9 54.91 A 2 2 -63.57 0 0 53.99 52.23 L 26.91 38.76 A 2 2 -63.57 0 0 24.23 39.67 L 24.15 39.83 A 2 2 -63.57 0 0 25.05 42.51 Z M 86.09 87.92 L 79.09 80.42 A 37.7 37.7 0 0 0 30.09 23.42 A 47 47 0 0 1 80.09 13.42 A 48 48 0 0 1 86.09 87.92 Z M 26.09 79.42 L 18.09 87.42 A 48.5 48.5 0 0 1 76.09 11.22 A 46.6 46.6 0 0 0 29.42 22.42 A 40 40 0 0 0 25.75 79.08 Z M 26.59 79.42 L 18.09 87.92 A 48.5 48.5 0 1 1 86.09 88.42 L 78.59 80.42 A 37 37 0 1 0 26.59 79.42 Z M 76.09 11.42 A 48 48 0 0 0 27.09 25.42 A 39 39 0 0 0 26.69 79.42",
    "textX": 0.5015,
    "textY": 0.9091
  },
  {
    "id": "mockup-controls/horizontal-interval-bar-1",
    "label": "Horizontal Interval Bar 1",
    "category": "Mockup UI",
    "width": 219,
    "height": 23,
    "background": "",
    "foreground": "M 31 0 L 31 23 M 57 0 L 57 23 M 84 0 L 84 23 M 109 0.401 L 109 23 M 135 0 L 135 23 M 161 0 L 161 23 M 188 0 L 188 23 M 4.5 9 L 214.5 9 A 4.5 4.5 0 0 1 219 13.5 L 219 13.5 A 4.5 4.5 0 0 1 214.5 18 L 4.5 18 A 4.5 4.5 0 0 1 0 13.5 L 0 13.5 A 4.5 4.5 0 0 1 4.5 9 Z M 60 9 L 160 9 L 160 18 L 60 18 Z M 57 5 L 62 9 L 62 23 L 52 23 L 52 9 Z M 161.2 5 L 166.2 9 L 166.2 23 L 156.2 23 L 156.2 9 Z"
  },
  {
    "id": "mockup-controls/horizontal-interval-bar-2",
    "label": "Horizontal Interval Bar 2",
    "category": "Mockup UI",
    "width": 219,
    "height": 23,
    "background": "",
    "foreground": "M 31 0 L 31 23 M 57 0 L 57 23 M 84 0 L 84 23 M 109 0.401 L 109 23 M 135 0 L 135 23 M 161 0 L 161 23 M 188 0 L 188 23 M 4.5 9 L 214.5 9 A 4.5 4.5 0 0 1 219 13.5 L 219 13.5 A 4.5 4.5 0 0 1 214.5 18 L 4.5 18 A 4.5 4.5 0 0 1 0 13.5 L 0 13.5 A 4.5 4.5 0 0 1 4.5 9 Z M 60 9 L 109.2 9 L 109.2 18 L 60 18 Z M 57 5 L 62 9 L 62 23 L 52 23 L 52 9 Z M 109 9 L 159 9 L 159 18 L 109 18 Z M 161.2 5 L 166.2 9 L 166.2 23 L 156.2 23 L 156.2 9 Z M 109 5 L 114 9 L 114 23 L 104 23 L 104 9 Z"
  },
  {
    "id": "mockup-controls/vertical-interval-bar-2",
    "label": "Vertical Interval Bar 2",
    "category": "Mockup UI",
    "width": 23,
    "height": 219,
    "background": "",
    "foreground": "M 23 31 L 0 31 M 23 57 L 0 57 M 23 84 L 0 84 M 22.6 109 L 0 109 M 23 135 L 0 135 M 23 161 L 0 161 M 23 188 L 0 188 M 9 0 L 10 0 A 5 5 90 0 0 5 5 L 5 214 A 5 5 90 0 0 10 219 L 9 219 A 5 5 90 0 0 14 214 L 14 5 A 5 5 90 0 0 9 0 Z M 14 60 L 5 60 L 5 109.2 L 14 109.2 Z M 18 57 L 14 62 L 0 62 L 0 52 L 14 52 Z M 14 109 L 5 109 L 5 159 L 14 159 Z M 18 161.2 L 14 166.2 L 0 166.2 L 0 156.2 L 14 156.2 Z M 18 109 L 14 114 L 0 114 L 0 104 L 14 104 Z"
  },
  {
    "id": "mockup-controls/vertical-interval-bar-1",
    "label": "Vertical Interval Bar 1",
    "category": "Mockup UI",
    "width": 23,
    "height": 219,
    "background": "",
    "foreground": "M 23 31 L 0 31 M 23 57 L 0 57 M 23 84 L 0 84 M 22.6 109 L 0 109 M 23 135 L 0 135 M 23 161 L 0 161 M 23 188 L 0 188 M 9 0 L 10 0 A 5 5 90 0 0 5 5 L 5 214 A 5 5 90 0 0 10 219 L 9 219 A 5 5 90 0 0 14 214 L 14 5 A 5 5 90 0 0 9 0 Z M 14 60 L 5 60 L 5 160 L 14 160 Z M 18 57 L 14 62 L 0 62 L 0 52 L 14 52 Z M 18 161.2 L 14 166.2 L 0 166.2 L 0 156.2 L 14 156.2 Z"
  },
  {
    "id": "mockup-controls/vertical-slidebar",
    "label": "Vertical Slidebar",
    "category": "Mockup UI",
    "width": 23,
    "height": 219,
    "background": "",
    "foreground": "M 23 31 L 0 31 M 23 57 L 0 57 M 23 84 L 0 84 M 22.6 109 L 0 109 M 23 135 L 0 135 M 23 161 L 0 161 M 23 188 L 0 188 M 9 0 L 10 0 A 5 5 90 0 0 5 5 L 5 214 A 5 5 90 0 0 10 219 L 9 219 A 5 5 90 0 0 14 214 L 14 5 A 5 5 90 0 0 9 0 Z M 18 109 L 14 114 L 0 114 L 0 104 L 14 104 Z"
  },
  {
    "id": "mockup-controls/on-off-button-1",
    "label": "On-Off Button 1",
    "category": "Mockup UI",
    "width": 130,
    "height": 31,
    "background": "",
    "foreground": "M 5.993 0 L 124.007 0 A 5.993 5.993 0 0 1 130 5.993 L 130 25.006999999999998 A 5.993 5.993 0 0 1 124.007 31 L 5.993 31 A 5.993 5.993 0 0 1 0 25.006999999999998 L 0 5.993 A 5.993 5.993 0 0 1 5.993 0 Z M 7.147 0 L 57.853 0 A 7.147 7.147 0 0 1 65 7.147 L 65 23.853 A 7.147 7.147 0 0 1 57.853 31 L 7.147 31 A 7.147 7.147 0 0 1 0 23.853 L 0 7.147 A 7.147 7.147 0 0 1 7.147 0 Z",
    "textX": 0.75,
    "textY": 0.5
  },
  {
    "id": "mockup-controls/on-off-button-2",
    "label": "On-Off Button 2",
    "category": "Mockup UI",
    "width": 130,
    "height": 31,
    "background": "",
    "foreground": "M 5.993 0 L 124.007 0 A 5.993 5.993 0 0 1 130 5.993 L 130 25.006999999999998 A 5.993 5.993 0 0 1 124.007 31 L 5.993 31 A 5.993 5.993 0 0 1 0 25.006999999999998 L 0 5.993 A 5.993 5.993 0 0 1 5.993 0 Z M 7.147 0 L 57.853 0 A 7.147 7.147 0 0 1 65 7.147 L 65 23.853 A 7.147 7.147 0 0 1 57.853 31 L 7.147 31 A 7.147 7.147 0 0 1 0 23.853 L 0 7.147 A 7.147 7.147 0 0 1 7.147 0 Z",
    "textX": 0.75,
    "textY": 0.5
  },
  {
    "id": "mockup-controls/on-off-button-3",
    "label": "On-Off Button 3",
    "category": "Mockup UI",
    "width": 130,
    "height": 31,
    "background": "",
    "foreground": "M 5.993 0 L 124.007 0 A 5.993 5.993 0 0 1 130 5.993 L 130 25.006999999999998 A 5.993 5.993 0 0 1 124.007 31 L 5.993 31 A 5.993 5.993 0 0 1 0 25.006999999999998 L 0 5.993 A 5.993 5.993 0 0 1 5.993 0 Z M 72.147 0 L 122.853 0 A 7.147 7.147 0 0 1 130 7.147 L 130 23.853 A 7.147 7.147 0 0 1 122.853 31 L 72.147 31 A 7.147 7.147 0 0 1 65 23.853 L 65 7.147 A 7.147 7.147 0 0 1 72.147 0 Z",
    "textX": 0.25,
    "textY": 0.5
  },
  {
    "id": "mockup-form-elements/alert-textbox",
    "label": "Alert Textbox",
    "category": "Mockup UI",
    "width": 713,
    "height": 70,
    "background": "",
    "foreground": "M 537 0 L 708 0 A 5 5 0 0 1 713 5 L 713 65 A 5 5 0 0 1 708 70 L 537 70 Z M 537 0 L 5 0 A 5 5 0 0 0 0 5 L 0 65 A 5 5 0 0 0 5 70 L 537 70 Z M 55 17 L 63 34 L 47 34 Z M 55 28 L 55 20 M 53.5 32 A 1.5 1.5 0 1 0 56.5 32 A 1.5 1.5 0 1 0 53.5 32 Z M 157 15 L 456 15 L 456 36 L 157 36 Z"
  },
  {
    "id": "mockup-form-elements/city-state-postal-code",
    "label": "City State Postal Code",
    "category": "Mockup UI",
    "width": 375,
    "height": 23,
    "background": "",
    "foreground": "M 7.45 0 L 172.55 0 A 7.45 7.45 0 0 1 180 7.45 L 180 15.220000000000002 A 7.45 7.45 0 0 1 172.55 22.67 L 7.45 22.67 A 7.45 7.45 0 0 1 0 15.220000000000002 L 0 7.45 A 7.45 7.45 0 0 1 7.45 0 Z M 193.19 0 L 251.14999999999995 0 A 8.52 8.52 0 0 1 259.66999999999996 8.52 L 259.66999999999996 14.48 A 8.52 8.52 0 0 1 251.14999999999995 23 L 193.19 23 A 8.52 8.52 0 0 1 184.67 14.48 L 184.67 8.52 A 8.52 8.52 0 0 1 193.19 0 Z M 271.54 0 L 366.8 0 A 7.87 7.87 0 0 1 374.67 7.87 L 374.67 15.129999999999999 A 7.87 7.87 0 0 1 366.8 23 L 271.54 23 A 7.87 7.87 0 0 1 263.67 15.129999999999999 L 263.67 7.87 A 7.87 7.87 0 0 1 271.54 0 Z M 248.67 11 L 253.67 11 L 251.17 15 Z",
    "textX": 0.5707,
    "textY": 0.5
  },
  {
    "id": "mockup-form-elements/date",
    "label": "Date",
    "category": "Mockup UI",
    "width": 135.5,
    "height": 25,
    "background": "",
    "foreground": "M 7.649 0 L 83.351 0 A 7.649 7.649 0 0 1 91 7.649 L 91 17.351 A 7.649 7.649 0 0 1 83.351 25 L 7.649 25 A 7.649 7.649 0 0 1 0 17.351 L 0 7.649 A 7.649 7.649 0 0 1 7.649 0 Z M 107.44800000000001 0 L 125.55199999999999 0 A 9.948 9.948 0 0 1 135.5 9.948 L 135.5 15.052 A 9.948 9.948 0 0 1 125.55199999999999 25 L 107.44800000000001 25 A 9.948 9.948 0 0 1 97.5 15.052 L 97.5 9.948 A 9.948 9.948 0 0 1 107.44800000000001 0 Z M 106 4 L 127 4 L 127 21 L 106 21 Z M 109.5 7.5 L 123.5 7.5 L 123.5 18.5 L 109.5 18.5 Z M 110 8 L 123 8 L 123 10 L 110 10 Z M 109.5 10.5 L 123.5 10.5 M 109.5 12.5 L 123.5 12.5 M 109.5 14.5 L 123.5 14.5 M 109.5 16.5 L 123.5 16.5 M 111.5 18.5 L 111.5 10.5 M 113.5 18.5 L 113.5 10.5 M 115.5 18.5 L 115.5 10.5 M 117.5 18.5 L 117.5 10.5 M 119.5 18.5 L 119.5 10.5 M 121.5 18.5 L 121.5 10.5 M 117.5 12.5 L 119.5 12.5 L 119.5 14.5 L 117.5 14.5 Z"
  },
  {
    "id": "mockup-form-elements/spinner",
    "label": "Spinner",
    "category": "Mockup UI",
    "width": 47,
    "height": 24,
    "background": "",
    "foreground": "M 37 0 L 44 0 A 3 3 0 0 1 47 3 L 47 21 A 3 3 0 0 1 44 24 L 37 24 Z M 37 0 L 37 24 M 37 12 L 47 12 M 40 8 L 44 8 L 42 5 Z M 40 17 L 44 17 L 42 20 Z M 0 0 L 37 0 L 37 24 L 0 24 Z"
  },
  {
    "id": "mockup-form-elements/select-field",
    "label": "Select Field",
    "category": "Mockup UI",
    "width": 185.5,
    "height": 24,
    "background": "",
    "foreground": "M 7.059 0 L 178.441 0 A 7.059 7.059 0 0 1 185.5 7.059 L 185.5 16.941 A 7.059 7.059 0 0 1 178.441 24 L 7.059 24 A 7.059 7.059 0 0 1 0 16.941 L 0 7.059 A 7.059 7.059 0 0 1 7.059 0 Z M 175 10.667 L 179 10.667 L 177 13.667 Z"
  },
  {
    "id": "mockup-form-elements/combo-box",
    "label": "Combo Box",
    "category": "Mockup UI",
    "width": 298,
    "height": 24,
    "background": "",
    "foreground": "M 6.754 0 L 290.94599999999997 0 A 6.754 6.754 0 0 1 297.7 6.754 L 297.7 17.246000000000002 A 6.754 6.754 0 0 1 290.94599999999997 24 L 6.754 24 A 6.754 6.754 0 0 1 0 17.246000000000002 L 0 6.754 A 6.754 6.754 0 0 1 6.754 0 Z M 287.5 0 L 287.5 0 A 10.5 10.5 0 0 1 298 10.5 L 298 13.5 A 10.5 10.5 0 0 1 287.5 24 L 287.5 24 A 10.5 10.5 0 0 1 277 13.5 L 277 10.5 A 10.5 10.5 0 0 1 287.5 0 Z M 285.5 10.5 L 289.5 10.5 L 287.5 13.5 Z M 277 0 L 277 24"
  },
  {
    "id": "mockup-form-elements/multi-select",
    "label": "Multi-select",
    "category": "Mockup UI",
    "width": 467,
    "height": 101,
    "background": "",
    "foreground": "M 264 23 L 467 23 L 467 101 L 264 101 Z M 0 23 L 203 23 L 203 101 L 0 101 Z M 228.71 65 L 238.29 65 A 11.21 11.21 0 0 1 249.5 76.21000000000001 L 249.5 76.78999999999999 A 11.21 11.21 0 0 1 238.29 88 L 228.71 88 A 11.21 11.21 0 0 1 217.5 76.78999999999999 L 217.5 76.21000000000001 A 11.21 11.21 0 0 1 228.71 65 Z M 0 0 L 203 0 L 203 23 L 0 23 Z M 264 0 L 467 0 L 467 23 L 264 23 Z M 193 34 L 198 34 L 195.5 29 Z M 192.667 91 L 197.667 91 L 195.167 96 Z M 187.5 23 L 187.5 101 M 187.5 39.5 L 203 39.5 M 187.5 85.5 L 203 85.5 M 195.5 40.5 L 195.5 40.5 A 7 7 0 0 1 202.5 47.5 L 202.5 58.5 A 7 7 0 0 1 195.5 65.5 L 195.5 65.5 A 7 7 0 0 1 188.5 58.5 L 188.5 47.5 A 7 7 0 0 1 195.5 40.5 Z M 228.71 34.5 L 238.29 34.5 A 11.21 11.21 0 0 1 249.5 45.71 L 249.5 46.29 A 11.21 11.21 0 0 1 238.29 57.5 L 228.71 57.5 A 11.21 11.21 0 0 1 217.5 46.29 L 217.5 45.71 A 11.21 11.21 0 0 1 228.71 34.5 Z M 230.5 43 L 236 45.5 L 230.5 48 M 236 74 L 230 76.5 L 236 79 M 457 34 L 462 34 L 459.5 29 Z M 456.667 91 L 461.667 91 L 459.167 96 Z M 451.5 23 L 451.5 101 M 451.5 39.5 L 467 39.5 M 451.5 85.5 L 467 85.5"
  },
  {
    "id": "mockup-form-elements/radio-button-off",
    "label": "Radio Button Off",
    "category": "Mockup UI",
    "width": 12,
    "height": 12,
    "background": "",
    "foreground": "M 0 6 A 6 6 0 1 0 12 6 A 6 6 0 1 0 0 6 Z"
  },
  {
    "id": "mockup-form-elements/radio-button-on",
    "label": "Radio Button On",
    "category": "Mockup UI",
    "width": 12,
    "height": 12,
    "background": "",
    "foreground": "M 0 6 A 6 6 0 1 0 12 6 A 6 6 0 1 0 0 6 Z M 2 6 A 4 4 0 1 0 10 6 A 4 4 0 1 0 2 6 Z"
  },
  {
    "id": "mockup-form-elements/checkbox-off",
    "label": "Checkbox Off",
    "category": "Mockup UI",
    "width": 13,
    "height": 13,
    "background": "",
    "foreground": "M 0 0 L 13 0 L 13 13 L 0 13 Z"
  },
  {
    "id": "mockup-form-elements/checkbox-on",
    "label": "Checkbox On",
    "category": "Mockup UI",
    "width": 13,
    "height": 13,
    "background": "",
    "foreground": "M 0 0 L 13 0 L 13 13 L 0 13 Z M 3.167 5.834 L 4.001 9.667 L 10.334 3.334"
  },
  {
    "id": "signs-tech/at-1",
    "label": "At 1",
    "category": "Ikon Teknologi",
    "width": 98.11,
    "height": 99,
    "background": "M 65.99 25.68 L 78.62 25.68 L 72.71 57.34 C 72.17 59.6 70.96 64.66 73.65 64.66 C 79.3 64.66 86.15 58.67 86.15 44.43 C 86.15 23.14 71.36 12.23 50.93 12.23 C 28.63 12.23 14.38 27.8 14.38 49.62 C 14.38 72.9 30.51 86.74 53.22 86.74 C 63.3 86.74 72.05 83.81 78.62 78.89 L 91.8 78.89 C 82.25 91.94 68.54 99 52.15 99 C 23.52 99 0 78.5 0 49.63 C 0 21.28 22.98 0 51.34 0 C 75 0 98.11 15.57 98.11 40.19 C 98.11 70.66 72.84 78.64 64.92 78.64 C 59.94 78.64 56.72 76.38 56.58 72.13 L 56.31 72.13 C 53.62 75.72 49.45 78.78 43.41 78.78 C 31.84 78.78 21.23 67.87 21.23 54.7 C 21.23 39.13 31.85 24.36 48.25 24.36 C 55.1 24.36 60.75 26.62 64.77 32.07 L 65.99 25.68 Z M 60.88 49.49 C 60.88 43.11 56.72 38.72 50.27 38.72 C 42.48 38.72 36.96 45.64 36.96 52.55 C 36.96 58.67 40.6 63.46 47.18 63.46 C 55.51 63.46 60.88 57.08 60.88 49.49 Z",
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
        "x": 0.99,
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
        "x": 0.875,
        "y": 0.125
      },
      {
        "name": "SE",
        "x": 0.87,
        "y": 0.87
      }
    ]
  },
  {
    "id": "signs-tech/at-2",
    "label": "At 2",
    "category": "Ikon Teknologi",
    "width": 99.38,
    "height": 95.07,
    "background": "M 11.06 79.09 C 3.69 70.55 0 60.69 0 49.5 C 0 36.18 4.48 24.87 13.44 15.56 C 23.39 5.18 36.73 0 53.48 0 C 67.98 0 79.39 3.67 87.7 11.03 C 95.48 17.97 99.38 26.97 99.38 38.04 C 99.38 47.35 96.6 55.3 91.04 61.9 C 85.48 68.5 79.26 71.79 72.37 71.79 C 68.34 71.79 65.36 70.82 63.45 68.88 C 61.54 66.94 60.58 64.6 60.58 61.86 C 60.58 61.41 60.62 60.94 60.7 60.45 C 60.78 59.95 60.88 59.45 61.01 58.91 C 58.85 63.61 56.12 66.93 52.82 68.87 C 49.52 70.81 46.12 71.78 42.61 71.78 C 37.6 71.78 33.53 69.96 30.42 66.32 C 27.3 62.69 25.75 58.01 25.75 52.3 C 25.75 44.17 28.41 37.01 33.73 30.8 C 39.04 24.59 44.76 21.49 50.87 21.49 C 55.02 21.49 58.46 22.7 61.17 25.1 C 63.88 27.51 65.32 30.41 65.48 33.8 L 68.53 23.51 L 77.52 23.51 L 69.39 50.34 C 68.78 52.43 68.33 54.1 68.05 55.36 C 67.77 56.63 67.62 57.75 67.62 58.73 C 67.62 60.56 68.18 61.9 69.3 62.74 C 70.42 63.58 71.69 63.99 73.12 63.99 C 77.76 63.99 81.93 61.57 85.62 56.7 C 89.31 51.84 91.15 45.49 91.15 37.65 C 91.15 28.17 87.85 20.73 81.25 15.32 C 74.65 9.91 65.77 7.2 54.61 7.2 C 39.13 7.2 27.29 11.73 19.1 20.8 C 12.06 28.55 8.56 38.24 8.56 49.92 C 8.56 60.13 11.9 68.71 18.58 75.65 C 26.4 83.86 37.55 87.96 52.01 87.96 C 58.78 87.96 65.07 86.89 70.9 84.75 C 76.73 82.61 82.06 79.72 86.91 76.08 L 90.94 81.59 C 87.28 84.86 81.79 87.92 74.5 90.78 C 67.21 93.64 59.18 95.07 50.42 95.07 C 33.39 95.07 20.27 89.74 11.06 79.09 Z M 60.01 30.9 C 58.32 28.88 56 27.87 53.03 27.87 C 48.39 27.87 44.37 30.61 40.97 36.11 C 37.58 41.61 35.88 47.07 35.88 52.5 C 35.88 56.5 36.75 59.56 38.51 61.66 C 40.25 63.76 42.45 64.81 45.1 64.81 C 50.59 64.81 54.88 61.59 57.94 55.16 C 61.02 48.73 62.55 42.92 62.55 37.73 C 62.55 35.2 61.7 32.93 60.01 30.9 Z",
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
        "x": 0.99,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.145,
        "y": 0.145
      },
      {
        "name": "SW",
        "x": 0.135,
        "y": 0.865
      },
      {
        "name": "NE",
        "x": 0.885,
        "y": 0.115
      },
      {
        "name": "SE",
        "x": 0.885,
        "y": 0.885
      }
    ]
  },
  {
    "id": "signs-tech/camera-1",
    "label": "Camera 1",
    "category": "Ikon Teknologi",
    "width": 98.87,
    "height": 84.51,
    "background": "M 25.79 44.91 C 19.46 44.91 14.31 50.11 14.31 56.51 C 14.31 62.91 19.46 68.12 25.79 68.12 C 32.12 68.12 37.27 62.91 37.27 56.51 C 37.27 50.11 32.11 44.91 25.79 44.91 Z M 51.07 0 L 10.72 0 C 4.8 0 0 4.87 0 10.85 L 0 73.67 C 0 79.64 4.81 84.51 10.73 84.51 L 51.08 84.51 C 56.99 84.51 61.8 79.64 61.8 73.67 L 61.8 10.85 C 61.79 4.87 56.98 0 51.07 0 Z M 25.79 72.46 C 17.09 72.46 10.02 65.31 10.02 56.51 C 10.02 47.72 17.09 40.57 25.79 40.57 C 34.48 40.57 41.55 47.72 41.55 56.51 C 41.55 65.3 34.48 72.46 25.79 72.46 Z M 44.7 25.77 C 39.45 25.77 35.18 21.45 35.18 16.14 C 35.18 10.83 39.45 6.51 44.7 6.51 C 49.95 6.51 54.23 10.83 54.23 16.14 C 54.23 21.45 49.96 25.77 44.7 25.77 Z M 44.7 10.84 C 41.82 10.84 39.47 13.22 39.47 16.14 C 39.47 19.06 41.82 21.43 44.7 21.43 C 47.59 21.43 49.94 19.06 49.94 16.14 C 49.94 13.22 47.59 10.84 44.7 10.84 Z M 65.07 60.53 L 69.36 60.53 L 69.36 13.84 L 65.07 13.84 L 65.07 60.53 Z M 73.21 60.53 L 77.5 60.53 L 77.5 16.33 L 73.21 16.33 L 73.21 60.53 Z M 85.64 30.68 L 85.64 22.83 L 81.34 22.83 L 81.34 64.67 L 65.14 64.67 L 65.14 69.01 L 85.57 69.01 L 85.57 68.94 L 85.64 68.94 L 85.64 59.98 L 98.87 59.98 L 98.87 30.68 Z",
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
        "x": 0.035,
        "y": 0.035
      },
      {
        "name": "SW",
        "x": 0.035,
        "y": 0.965
      }
    ]
  },
  {
    "id": "signs-tech/camera-2",
    "label": "Camera 2",
    "category": "Ikon Teknologi",
    "width": 99.25,
    "height": 72.39,
    "background": "M 58.38 17.95 C 66.28 17.95 73.13 22.33 76.91 28.78 L 99.22 28.81 L 99.22 16.63 C 99.22 12.1 95.6 8.42 91.16 8.42 L 8.03 8.42 C 3.58 8.42 0 12.1 0 16.63 L 0.02 28.71 L 39.83 28.74 C 43.64 22.31 50.47 17.95 58.38 17.95 Z M 20.84 4.56 L 13.44 4.56 L 12.59 7.27 L 21.45 7.27 L 20.84 4.56 Z M 87.52 3.11 L 77.67 3.11 L 75.93 7.3 L 89.12 7.3 L 87.52 3.11 Z M 53.73 5.85 L 45.26 5.85 L 45.26 1.67 L 53.73 1.67 L 53.73 5.85 Z M 61.5 0 L 37.57 0 L 32.64 7.35 L 66.01 7.35 L 61.5 0 Z M 78.07 30.97 C 79.3 33.74 80.03 36.78 80.03 40.03 C 80.03 52.21 70.33 62.1 58.38 62.1 C 46.41 62.1 36.71 52.21 36.71 40.03 C 36.71 36.79 37.43 33.74 38.67 30.96 L 0 30.96 L 0 64.21 C 0 68.72 3.58 72.39 8.04 72.39 L 91.17 72.39 C 95.61 72.39 99.23 68.71 99.23 64.21 L 99.25 30.97 L 78.07 30.97 Z M 70.18 32.77 C 69.84 32.15 69.41 31.58 68.95 31.03 C 66.42 27.93 62.64 25.89 58.38 25.89 C 54.1 25.89 50.32 27.92 47.79 31 C 47.33 31.56 46.9 32.14 46.53 32.77 C 45.26 34.9 44.49 37.35 44.49 40.02 C 44.49 47.81 50.7 54.13 58.37 54.13 C 66 54.13 72.22 47.8 72.22 40.02 C 72.22 37.36 71.47 34.9 70.18 32.77 Z",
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
        "x": 0.03,
        "y": 0.14
      },
      {
        "name": "SW",
        "x": 0.03,
        "y": 0.98
      },
      {
        "name": "NE",
        "x": 0.97,
        "y": 0.14
      },
      {
        "name": "SE",
        "x": 0.97,
        "y": 0.98
      }
    ]
  },
  {
    "id": "signs-tech/cell-phone",
    "label": "Cell Phone",
    "category": "Ikon Teknologi",
    "width": 47.62,
    "height": 98.88,
    "background": "M 9.15 98.09 C 8.04 97.79 5.94 96.49 4.49 95.19 C 0 91.16 0.14 92.49 0.14 55.58 C 0.15 33.72 0.34 22.65 0.74 21.2 C 1.61 18.04 6.25 13.57 9.13 13.11 L 11.34 12.76 L 11.52 7.51 C 11.74 1.32 12.48 0 15.74 0 C 18.92 0 19.5 1.09 19.5 7.08 L 19.5 12.2 L 28.78 12.46 C 36.8 12.68 38.35 12.87 40.25 13.84 C 43.13 15.31 46.19 18.74 46.9 21.3 C 47.27 22.64 47.47 34.52 47.47 55.58 C 47.47 92.47 47.62 91.16 43.14 95.17 C 41.48 96.65 39.63 97.74 38.11 98.12 C 35.13 98.88 12.01 98.84 9.15 98.09 Z M 41.99 46.58 C 42.67 45.9 42.96 24.01 42.31 22.32 C 42.02 21.57 39.91 21.47 24.08 21.47 C 8.25 21.47 6.14 21.57 5.85 22.32 C 5.2 24.01 5.49 45.9 6.17 46.58 C 7.09 47.5 41.07 47.5 41.99 46.58 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N1",
        "x": 0.5,
        "y": 0.125
      },
      {
        "name": "N2",
        "x": 0.33,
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
        "x": 0.09,
        "y": 0.16
      },
      {
        "name": "SW",
        "x": 0.09,
        "y": 0.96
      },
      {
        "name": "NE",
        "x": 0.91,
        "y": 0.16
      },
      {
        "name": "SE",
        "x": 0.91,
        "y": 0.96
      }
    ]
  },
  {
    "id": "signs-tech/command",
    "label": "Command",
    "category": "Ikon Teknologi",
    "width": 99.01,
    "height": 99.12,
    "background": "M 79.79 60.64 L 68.5 60.64 L 68.5 38.47 L 79.79 38.47 C 90.38 38.47 99 29.84 99 19.23 C 99.01 8.62 90.39 0 79.79 0 C 69.2 0 60.58 8.63 60.58 19.24 L 60.58 30.55 L 38.43 30.55 L 38.43 19.23 C 38.43 8.62 29.81 0 19.22 0 C 8.63 0 0 8.62 0 19.23 C 0 29.84 8.62 38.47 19.21 38.47 L 30.5 38.47 L 30.5 60.64 L 19.22 60.64 C 8.62 60.64 0 69.27 0 79.88 C 0 90.49 8.62 99.12 19.22 99.12 C 29.82 99.12 38.43 90.49 38.43 79.88 L 38.43 68.58 L 60.58 68.58 L 60.58 79.88 C 60.58 90.49 69.2 99.12 79.79 99.12 C 90.39 99.12 99.01 90.49 99.01 79.88 C 99.01 69.27 90.39 60.64 79.79 60.64 Z M 68.5 19.23 C 68.5 13 73.56 7.93 79.79 7.93 C 86.02 7.93 91.08 13 91.08 19.23 C 91.08 25.46 86.02 30.54 79.79 30.54 L 68.5 30.54 L 68.5 19.23 Z M 19.22 30.54 C 12.99 30.54 7.93 25.47 7.93 19.23 C 7.93 13 12.99 7.93 19.22 7.93 C 25.45 7.93 30.51 13 30.51 19.23 L 30.51 30.54 L 19.22 30.54 Z M 30.51 79.88 C 30.51 86.11 25.45 91.18 19.22 91.18 C 12.99 91.18 7.93 86.11 7.93 79.88 C 7.93 73.65 12.99 68.58 19.22 68.58 L 30.51 68.58 L 30.51 79.88 Z M 38.43 60.64 L 38.43 38.47 L 60.58 38.47 L 60.58 60.64 L 38.43 60.64 Z M 79.79 91.19 C 73.56 91.19 68.5 86.12 68.5 79.89 L 68.5 68.58 L 79.79 68.58 C 86.02 68.58 91.08 73.65 91.08 79.88 C 91.08 86.12 86.02 91.19 79.79 91.19 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.31
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.69
      },
      {
        "name": "W",
        "x": 0.31,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.69,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.055,
        "y": 0.055
      },
      {
        "name": "SW",
        "x": 0.055,
        "y": 0.945
      },
      {
        "name": "NE",
        "x": 0.945,
        "y": 0.055
      },
      {
        "name": "SE",
        "x": 0.945,
        "y": 0.945
      }
    ]
  },
  {
    "id": "signs-tech/computer",
    "label": "Computer",
    "category": "Ikon Teknologi",
    "width": 98.99,
    "height": 98.67,
    "background": "M 85.05 82.33 L 85.05 75.67 L 68.66 75.67 L 68.66 71.86 L 96.48 71.86 C 97.48 71.86 98.29 71.12 98.29 70.22 L 98.29 1.65 C 98.29 0.74 97.48 0 96.48 0 L 2.16 0 C 1.16 0 0.35 0.74 0.35 1.65 L 0.35 70.21 C 0.35 71.12 1.16 71.85 2.16 71.85 L 30.32 71.85 L 30.32 75.66 L 13.94 75.66 L 13.94 82.32 L 0 91.37 L 0 98.67 L 98.99 98.67 L 98.99 91.37 L 85.05 82.33 Z M 6.97 65.37 L 6.97 5.96 C 6.97 5.18 7.67 4.54 8.52 4.54 L 89.76 4.54 C 90.62 4.54 91.31 5.18 91.31 5.96 L 91.31 65.37 C 91.31 66.16 90.61 66.79 89.76 66.79 L 8.53 66.79 C 7.67 66.79 6.97 66.15 6.97 65.37 Z M 4.87 91.05 L 17.43 82.96 L 81.56 82.96 L 94.1 91.05 L 4.87 91.05 Z",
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
        "x": 0.995,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.007,
        "y": 0.007
      },
      {
        "name": "SW",
        "x": 0,
        "y": 1
      },
      {
        "name": "NE",
        "x": 0.99,
        "y": 0.007
      },
      {
        "name": "SE",
        "x": 1,
        "y": 1
      }
    ]
  },
  {
    "id": "signs-tech/crop",
    "label": "Crop",
    "category": "Ikon Teknologi",
    "width": 99.12,
    "height": 99.21,
    "background": "M 81.4 72.09 L 81.4 23.44 L 97.61 7.42 L 90.3 0 L 75.38 14.75 L 25.18 14.75 L 25.18 1.01 L 14.76 1.01 L 14.76 14.75 L 0 14.75 L 0 25.17 L 14.77 25.17 L 14.77 82.52 L 70.99 82.52 L 70.99 99.21 L 81.4 99.21 L 81.4 82.52 L 99.12 82.52 L 99.12 72.09 L 81.4 72.09 Z M 64.82 25.17 L 25.18 64.33 L 25.18 25.17 L 64.82 25.17 Z M 32.15 72.09 L 70.99 33.73 L 70.99 72.09 L 32.15 72.09 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.15
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.83
      },
      {
        "name": "W",
        "x": 0.15,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.82,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.15,
        "y": 0.01
      },
      {
        "name": "SW",
        "x": 0.15,
        "y": 0.83
      },
      {
        "name": "NE",
        "x": 0.95,
        "y": 0.04
      },
      {
        "name": "SE",
        "x": 0.82,
        "y": 1
      }
    ]
  },
  {
    "id": "signs-tech/cut",
    "label": "Cut",
    "category": "Ikon Teknologi",
    "width": 100.54,
    "height": 72.986,
    "background": "M 12.643 0.039 C 12.401 0.042 12.16 0.05 11.919 0.063 C 8.075 0.27 4.255 1.949 2.128 5.362 C 0 8.776 0.175 12.945 1.683 16.488 C 3.191 20.031 5.991 23.207 9.732 25.539 C 11.904 26.892 14.192 27.834 16.481 28.347 C 24.896 30.562 30.96 31 37.841 36.493 C 30.96 41.987 24.896 42.424 16.481 44.639 C 14.192 45.152 11.904 46.094 9.732 47.448 C 5.991 49.779 3.191 52.955 1.683 56.498 C 0.175 60.041 0 64.21 2.128 67.624 C 4.255 71.038 8.075 72.717 11.919 72.923 C 12.16 72.936 12.401 72.945 12.643 72.947 C 16.274 72.986 20.083 71.871 23.59 69.685 C 27.331 67.353 30.131 64.177 31.639 60.634 C 33.09 57.227 33.306 53.242 31.428 49.906 L 46.393 41.353 L 82.836 60.766 C 86.365 62.821 90.775 61.138 93.767 58.709 L 54.896 36.493 L 93.767 14.278 C 90.775 11.848 86.365 10.165 82.836 12.22 L 46.393 31.633 L 31.428 23.081 C 33.306 19.744 33.09 15.759 31.639 12.352 C 30.131 8.81 27.331 5.633 23.59 3.301 C 20.083 1.116 16.274 0 12.643 0.039 Z M 12.716 7.424 C 14.741 7.409 17.29 8.075 19.685 9.568 C 22.24 11.16 24.028 13.324 24.845 15.243 C 25.661 17.162 25.549 18.576 24.928 19.572 C 24.307 20.569 23.088 21.29 21.005 21.402 C 18.923 21.514 16.192 20.864 13.637 19.272 C 11.082 17.68 9.296 15.515 8.479 13.596 C 7.662 11.677 7.773 10.265 8.394 9.268 C 9.015 8.272 10.235 7.548 12.318 7.436 C 12.448 7.429 12.581 7.425 12.716 7.424 Z M 9.457 34.482 L 9.457 38.504 L 23.331 38.504 L 23.331 34.482 Z M 67.75 34.482 L 67.75 38.504 L 81.624 38.504 L 81.624 34.482 Z M 86.665 34.482 L 86.665 38.504 L 100.54 38.504 L 100.54 34.482 Z M 20.607 51.572 C 20.742 51.573 20.875 51.577 21.005 51.584 C 23.088 51.696 24.307 52.418 24.928 53.414 C 25.549 54.41 25.661 55.825 24.845 57.744 C 24.028 59.663 22.24 61.826 19.685 63.418 C 17.29 64.911 14.741 65.577 12.716 65.562 C 12.581 65.561 12.448 65.557 12.318 65.55 C 10.235 65.438 9.015 64.715 8.394 63.718 C 7.773 62.722 7.662 61.309 8.479 59.391 C 9.296 57.472 11.082 55.307 13.637 53.714 C 16.032 52.221 18.582 51.557 20.607 51.572 Z",
    "foreground": ""
  },
  {
    "id": "signs-tech/eject",
    "label": "Eject",
    "category": "Ikon Teknologi",
    "width": 98.75,
    "height": 77.71,
    "background": "M 98.74 50 L 98.75 50 L 49.37 0 L 0 50 L 0 50 Z M 0 60.01 L 98.75 60.01 L 98.75 77.71 L 0 77.71 Z",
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
        "y": 0.64
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.64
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
      }
    ]
  },
  {
    "id": "signs-tech/ethernet",
    "label": "Ethernet",
    "category": "Ikon Teknologi",
    "width": 99.02,
    "height": 48.11,
    "background": "",
    "foreground": "M 23.82 38.26 L 9.76 24.06 L 23.82 9.85 L 23.82 0 L 0 24.06 L 23.82 48.11 Z M 75.2 38.26 L 89.27 24.06 L 75.2 9.85 L 75.2 0 L 99.02 24.06 L 75.2 48.11 Z M 25.66 24.060000000000002 A 5.55 5.55 0 1 0 36.76 24.060000000000002 A 5.55 5.55 0 1 0 25.66 24.060000000000002 Z M 43.96 24.060000000000002 A 5.55 5.55 0 1 0 55.06 24.060000000000002 A 5.55 5.55 0 1 0 43.96 24.060000000000002 Z M 62.26 24.060000000000002 A 5.55 5.55 0 1 0 73.36 24.060000000000002 A 5.55 5.55 0 1 0 62.26 24.060000000000002 Z",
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
        "x": 0.24,
        "y": 0
      },
      {
        "name": "SW",
        "x": 0.24,
        "y": 1
      },
      {
        "name": "NE",
        "x": 0.76,
        "y": 0
      },
      {
        "name": "SE",
        "x": 0.76,
        "y": 1
      }
    ]
  },
  {
    "id": "signs-tech/firewire",
    "label": "Firewire",
    "category": "Ikon Teknologi",
    "width": 93.34,
    "height": 99,
    "background": "M 33.72 73.94 L 59.04 73.94 L 59.04 82.29 L 33.72 82.29 Z M 33.72 90.65 L 59.04 90.65 L 59.04 99 L 33.72 99 Z M 46.38 27.6 C 35.81 27.6 27.24 36.08 27.24 46.54 C 27.24 57 35.81 65.48 46.38 65.48 C 56.95 65.48 65.52 57 65.52 46.54 C 65.52 36.08 56.95 27.6 46.38 27.6 Z M 46.55 57.22 C 40.62 57.22 35.81 52.46 35.81 46.59 C 35.81 40.72 40.62 35.96 46.55 35.96 C 52.48 35.96 57.29 40.72 57.29 46.59 C 57.29 52.46 52.48 57.22 46.55 57.22 Z M 58.04 19.47 L 77.7 0 L 93.34 15.58 L 73.68 34.85 Z M 0 18.49 L 17.9 0.76 L 23.87 6.58 L 5.96 24.4 Z M 11.93 30.21 L 17.9 36.12 L 35.8 18.4 L 29.84 12.48 Z",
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
        "x": 0.29,
        "y": 0.47
      },
      {
        "name": "E",
        "x": 0.7,
        "y": 0.47
      },
      {
        "name": "NW",
        "x": 0.095,
        "y": 0.095
      },
      {
        "name": "NE",
        "x": 0.92,
        "y": 0.08
      }
    ]
  },
  {
    "id": "signs-tech/fullscreen",
    "label": "Fullscreen",
    "category": "Ikon Teknologi",
    "width": 100,
    "height": 100,
    "background": "M 0 0 L 0 30 L 9.697 20.304 L 31.681 42.288 L 42.287 31.681 L 20.303 9.697 L 30 0 Z M 70 0 L 79.696 9.697 L 57.712 31.681 L 68.319 42.287 L 90.303 20.303 L 100 30 L 100 0 Z M 31.681 57.712 L 9.697 79.697 L 0 70 L 0 100 L 30 100 L 20.304 90.303 L 42.288 68.319 Z M 68.319 57.712 L 57.712 68.319 L 79.697 90.303 L 70 100 L 100 100 L 100 70 L 90.303 79.696 Z",
    "foreground": ""
  },
  {
    "id": "signs-tech/fullscreen-exit",
    "label": "Fullscreen Exit",
    "category": "Ikon Teknologi",
    "width": 100,
    "height": 100,
    "background": "M 10.607 0 L 0 10.607 L 21.984 32.591 L 12.288 42.288 L 42.287 42.288 L 42.287 12.288 L 32.591 21.984 Z M 89.393 0 L 67.409 21.984 L 57.712 12.288 L 57.712 42.287 L 87.712 42.287 L 78.015 32.591 L 100 10.607 Z M 12.288 57.712 L 21.984 67.409 L 0 89.393 L 10.607 100 L 32.591 78.015 L 42.288 87.712 L 42.288 57.712 Z M 57.712 57.712 L 57.712 87.712 L 67.409 78.015 L 89.393 100 L 100 89.393 L 78.015 67.409 L 87.712 57.712 Z",
    "foreground": ""
  },
  {
    "id": "signs-tech/mail",
    "label": "Mail",
    "category": "Ikon Teknologi",
    "width": 99.13,
    "height": 75.42,
    "background": "M 99.12 75.42 L 0 75.42 L 0 0 L 99.13 0 L 99.13 75.42 L 99.12 75.42 Z M 11.73 68.44 L 87.4 68.44 L 62.5 42.73 L 57.79 47.52 C 55.75 49.58 52.83 50.76 49.76 50.76 C 49.74 50.76 49.73 50.76 49.71 50.76 C 46.63 50.75 43.7 49.54 41.67 47.46 L 36.88 42.56 L 11.73 68.44 L 11.73 68.44 Z M 6.91 11.97 L 6.91 63.43 L 32 37.59 L 6.91 11.97 L 6.91 11.97 Z M 67.37 37.78 L 92.21 63.43 L 92.21 12.55 L 67.37 37.78 L 67.37 37.78 Z M 11.74 6.98 L 46.58 42.55 C 47.33 43.32 48.48 43.77 49.73 43.77 C 49.74 43.77 49.74 43.77 49.75 43.77 C 50.98 43.77 52.15 43.33 52.88 42.59 L 87.94 6.98 L 11.74 6.98 L 11.74 6.98 Z",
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
    "id": "signs-tech/next",
    "label": "Next",
    "category": "Ikon Teknologi",
    "width": 100,
    "height": 80,
    "background": "M 100 0 L 100 80 L 90 80 L 90 0 L 100 0 Z M 0 80 L 45 40 L 0 0 L 0 80 Z M 45 40 L 45 80 L 90 40 L 45 0 L 45 40 Z",
    "foreground": ""
  },
  {
    "id": "signs-tech/power",
    "label": "Power",
    "category": "Ikon Teknologi",
    "width": 91.9,
    "height": 98.87,
    "background": "M 0.02 52.96 C 0 40.24 5.34 30.61 10.5 24.5 L 10.5 24.5 C 15.69 18.34 20.72 15.37 21.18 15.09 L 21.18 15.09 C 24.55 13.12 28.88 14.25 30.85 17.62 L 30.85 17.62 C 32.82 20.97 31.7 25.28 28.36 27.26 L 28.36 27.26 L 28.36 27.26 C 28.36 27.26 28.36 27.26 28.35 27.27 L 28.35 27.27 C 28.34 27.27 28.33 27.28 28.31 27.3 L 28.31 27.3 C 28.24 27.34 28.12 27.42 27.94 27.54 L 27.94 27.54 C 27.59 27.77 27.04 28.16 26.37 28.69 L 26.37 28.69 C 25.02 29.75 23.17 31.4 21.34 33.58 L 21.34 33.58 C 17.67 38 14.17 44.26 14.16 52.98 L 14.16 52.98 C 14.16 61.77 17.71 69.67 23.47 75.45 L 23.47 75.45 C 29.25 81.21 37.16 84.76 45.95 84.76 L 45.95 84.76 C 54.74 84.76 62.65 81.21 68.43 75.45 L 68.43 75.45 C 74.2 69.68 77.74 61.77 77.75 52.98 L 77.75 52.98 C 77.73 44.53 74.46 38.4 70.91 34 L 70.91 34 C 67.54 29.83 63.93 27.5 63.57 27.29 L 63.57 27.29 C 63.57 27.29 63.56 27.29 63.56 27.28 L 63.56 27.28 C 63.55 27.28 63.55 27.28 63.55 27.27 L 63.55 27.27 C 63.55 27.27 63.54 27.27 63.54 27.27 L 63.54 27.27 L 63.54 27.27 C 60.2 25.29 59.09 20.98 61.05 17.63 L 61.05 17.63 C 63.02 14.26 67.35 13.13 70.72 15.1 L 70.72 15.1 C 71.17 15.38 76.21 18.35 81.4 24.51 L 81.4 24.51 C 86.56 30.62 91.9 40.25 91.88 52.98 L 91.88 52.98 C 91.86 78.31 71.3 98.86 45.94 98.87 L 45.94 98.87 C 20.59 98.86 0.03 78.31 0.02 52.96 L 0.02 52.96 Z M 38.88 49.43 L 38.88 28.24 L 38.88 7.06 C 38.88 3.16 42.04 0 45.95 0 L 45.95 0 C 49.85 0 53.01 3.16 53.01 7.06 L 53.01 7.06 L 53.01 28.25 L 53.01 49.44 L 53.01 49.44 C 53.01 53.34 49.84 56.5 45.95 56.5 L 45.95 56.5 C 42.04 56.49 38.88 53.33 38.88 49.43 L 38.88 49.43 Z",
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
        "y": 0.54
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.54
      },
      {
        "name": "NW",
        "x": 0.14,
        "y": 0.22
      },
      {
        "name": "SW",
        "x": 0.14,
        "y": 0.86
      },
      {
        "name": "NE",
        "x": 0.86,
        "y": 0.22
      },
      {
        "name": "SE",
        "x": 0.86,
        "y": 0.86
      }
    ]
  },
  {
    "id": "signs-tech/previous",
    "label": "Previous",
    "category": "Ikon Teknologi",
    "width": 100,
    "height": 80,
    "background": "M 0 0 L 0 80 L 10 80 L 10 0 L 0 0 Z M 100 80 L 55 40 L 100 0 L 100 80 Z M 55 40 L 55 80 L 10 40 L 55 0 L 55 40 Z",
    "foreground": ""
  },
  {
    "id": "signs-tech/radio",
    "label": "Radio",
    "category": "Ikon Teknologi",
    "width": 99.25,
    "height": 56.2,
    "background": "M 79.74 51.4 C 88.04 51.4 94.79 44.63 94.79 36.25 C 94.79 27.86 88.04 21.07 79.74 21.07 C 71.4 21.07 64.67 27.86 64.67 36.25 C 64.67 44.63 71.4 51.4 79.74 51.4 M 19.67 51.4 C 27.97 51.4 34.74 44.63 34.74 36.25 C 34.74 27.86 27.98 21.07 19.67 21.07 C 11.34 21.07 4.6 27.86 4.6 36.25 C 4.61 44.63 11.35 51.4 19.67 51.4 M 60.98 21.2 L 38.47 21.2 L 38.47 36.33 L 60.98 36.33 L 60.98 21.2 Z M 75.86 5.16 L 23.78 5.16 L 23.78 14.95 L 75.87 14.95 L 75.87 5.16 Z M 81.88 14.94 L 99.25 14.94 L 99.25 56.2 L 0 56.2 L 0 14.94 L 17.78 14.94 L 17.81 6.05 C 17.81 2.71 20.47 0 23.79 0 L 75.86 0 C 79.15 0 81.84 2.71 81.84 6.05 L 81.88 14.94 Z",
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
        "y": 0.63
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.63
      },
      {
        "name": "NW",
        "x": 0,
        "y": 0.265
      },
      {
        "name": "SW",
        "x": 0,
        "y": 1
      },
      {
        "name": "NE",
        "x": 1,
        "y": 0.265
      },
      {
        "name": "SE",
        "x": 1,
        "y": 1
      }
    ]
  },
  {
    "id": "signs-tech/rss",
    "label": "RSS",
    "category": "Ikon Teknologi",
    "width": 98.54,
    "height": 99,
    "background": "M 65.32 98.88 L 46.17 98.88 C 46.17 73.29 25.5 52.55 0 52.55 L 0 52.55 L 0 33.34 C 36.08 33.34 65.32 62.68 65.32 98.88 Z M 78.84 98.88 C 78.84 55.19 43.55 19.78 0 19.78 L 0 0 C 54.42 0 98.54 44.27 98.54 98.88 L 78.84 98.88 Z M 0 85.5 A 13.5 13.5 0 1 1 27 85.5 A 13.5 13.5 0 1 1 0 85.5 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.13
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
        "x": 0.87,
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
        "name": "SE",
        "x": 1,
        "y": 1
      }
    ]
  },
  {
    "id": "signs-tech/telephone-1",
    "label": "Telephone 1",
    "category": "Ikon Teknologi",
    "width": 42.69,
    "height": 100.08,
    "background": "M 35.57 22.59 L 35.61 0.67 L 40.87 0.65 C 40.87 0.65 42.5 1.32 42.51 2.3 C 42.51 3.29 42.46 20.06 42.46 20.06 C 42.46 20.06 42.35 21.52 40.88 21.73 C 40.17 21.83 35.57 22.59 35.57 22.59 L 35.57 22.59 L 35.57 22.59 Z M 13.65 84.17 C 21.07 100.08 26.83 98.91 26.83 98.91 L 34.11 98.88 L 34.09 76.96 C 34.09 76.96 20.91 76.52 19.43 73.07 L 19.49 26.86 C 20.95 23.4 33.81 22.85 33.81 22.85 L 33.73 0.94 L 26.38 0.97 C 26.38 0.97 20.92 0 13.33 15.85 C 0 43.7 9.24 74.7 13.65 84.17 L 13.65 84.17 L 13.65 84.17 Z M 35.78 77.25 L 35.8 98.88 L 41.11 98.86 C 41.11 98.86 42.69 98.18 42.69 97.19 C 42.69 96.2 42.68 80.43 42.68 80.43 C 42.68 80.43 42.46 78.29 40.99 78.1 C 40.28 78.01 35.78 77.25 35.78 77.25 L 35.78 77.25 L 35.78 77.25 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.035
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.965
      },
      {
        "name": "W",
        "x": 0.15,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NE",
        "x": 0.98,
        "y": 0.01
      },
      {
        "name": "SE",
        "x": 0.98,
        "y": 0.985
      }
    ]
  },
  {
    "id": "signs-tech/telephone-2",
    "label": "Telephone 2",
    "category": "Ikon Teknologi",
    "width": 36.08,
    "height": 98.62,
    "background": "M 22.81 0 C 18.13 0.53 1.03 8.23 0.52 47.98 C 0 89.82 18.13 98.62 22.86 98.55 L 22.86 70.9 C 18.97 70.88 18.18 66.68 17.26 58.02 C 16.69 52.27 16.52 45.18 17.26 38.13 C 17.82 33.17 18.75 28.34 22.86 28.33 L 22.81 0 L 22.81 0 Z M 32.95 98.6 C 34.78 98.58 36.08 97.12 36.08 95.47 L 36.08 95.47 C 36.08 95.47 36.08 73.93 36.08 73.94 C 36.08 72.21 34.68 70.86 32.95 70.85 L 25.03 70.85 L 25.03 98.6 C 25.03 98.6 32.95 98.59 32.95 98.6 L 32.95 98.6 L 32.95 98.6 Z M 32.95 28.34 C 34.78 28.34 36.08 26.89 36.08 25.26 L 36.08 25.26 C 36.08 25.26 36.08 3.08 36.08 3.08 C 36.08 1.36 34.67 0.01 32.95 0 L 25.03 0 L 25.03 28.34 C 25.03 28.34 32.95 28.36 32.95 28.34 L 32.95 28.34 L 32.95 28.34 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.015
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.985
      },
      {
        "name": "W",
        "x": 0.015,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 1,
        "y": 0.5
      },
      {
        "name": "NE",
        "x": 0.98,
        "y": 0.01
      },
      {
        "name": "SE",
        "x": 0.98,
        "y": 0.985
      }
    ]
  },
  {
    "id": "signs-tech/telephone-3",
    "label": "Telephone 3",
    "category": "Ikon Teknologi",
    "width": 74.83,
    "height": 101.04,
    "background": "M 21.83 0.56 C 21.83 0.56 0 0.84 0.29 20.26 C 0.57 39.68 4.54 56.85 11.06 66.42 C 17.58 75.99 34.3 101.04 53.3 98.51 C 53.3 98.51 62.66 96.54 69.74 92.03 L 46.78 74.3 C 46.78 74.3 39.98 78.52 35.72 72.89 C 31.47 67.26 18.14 41.09 18.14 41.09 C 18.14 41.09 14.45 32.65 22.68 28.99 L 21.83 0.56 Z M 24.39 0.56 C 24.39 0.56 26.09 0 29.21 1.69 C 32.33 3.38 32.33 4.78 32.33 4.78 L 32.61 24.2 C 32.61 24.2 31.76 25.33 30.63 26.45 C 29.5 27.58 25.81 29.27 25.24 28.14 C 24.67 27.02 24.39 0.56 24.39 0.56 Z M 48.69 72.23 L 55 68.96 C 55 68.96 56.42 68.68 58.68 70.09 C 60.95 71.5 72.85 80.79 72.85 80.79 C 72.85 80.79 74.83 82.48 74.27 84.45 C 73.7 86.42 72.29 90.64 72.29 90.64 L 48.69 72.23 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.325,
        "y": 0
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.94
      },
      {
        "name": "W",
        "x": 0.06,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.99,
        "y": 0.82
      },
      {
        "name": "NW",
        "x": 0.1,
        "y": 0.05
      }
    ]
  },
  {
    "id": "signs-tech/telephone-4",
    "label": "Telephone 4",
    "category": "Ikon Teknologi",
    "width": 71.6,
    "height": 99,
    "background": "M 20.68 40.46 L 26.63 40.46 C 28.32 40.46 29.68 39.13 29.68 37.47 L 29.68 19.91 C 29.68 18.25 28.32 16.91 26.63 16.91 L 20.68 16.91 L 20.68 40.46 Z M 20.68 75.44 L 26.63 75.44 C 28.32 75.44 29.68 76.78 29.68 78.44 L 29.68 96 C 29.68 97.65 28.32 98.99 26.63 98.99 L 20.68 98.99 L 20.68 75.44 Z M 13.56 57.96 C 13.51 41.91 16.56 40.47 18.3 40.47 C 18.49 40.47 18.61 40.47 18.8 40.47 L 18.8 16.92 C 18.8 16.92 18.35 16.92 18.18 16.92 C 15.09 16.92 0 22.44 0 57.96 C 0 93.47 15.09 99 18.18 99 C 18.35 99 18.8 99 18.8 99 L 18.8 75.44 C 18.61 75.44 18.49 75.44 18.3 75.44 C 16.56 75.44 13.61 73.99 13.56 57.96 Z M 34.01 23.66 C 35.03 24.87 35.58 26.4 35.58 27.98 C 35.58 29.56 35.03 31.09 34.01 32.3 L 37.37 35.03 C 39.01 33.05 39.92 30.54 39.92 27.97 C 39.92 25.4 39.02 22.89 37.37 20.91 L 34.01 23.66 Z M 44.8 42.92 C 48.47 38.95 50.49 33.8 50.49 28.42 C 50.49 23.06 48.49 17.91 44.82 13.95 L 41.56 16.77 C 44.51 19.95 46.15 24.09 46.15 28.42 C 46.15 32.77 44.51 36.92 41.51 40.11 L 44.8 42.92 Z M 52.22 50.8 C 57.91 44.85 61.05 37.05 61.05 28.86 C 61.05 20.69 57.93 12.92 52.29 6.97 L 49.08 9.87 C 53.98 15.02 56.7 21.77 56.7 28.86 C 56.7 35.98 53.99 42.74 49.04 47.9 L 52.22 50.8 Z M 59.67 58.69 C 67.36 50.75 71.6 40.31 71.6 29.3 C 71.6 18.33 67.39 7.93 59.75 0 L 56.61 2.97 C 63.48 10.09 67.27 19.45 67.27 29.3 C 67.27 39.2 63.46 48.58 56.53 55.71 L 59.67 58.69 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.38,
        "y": 0.17
      },
      {
        "name": "S",
        "x": 0.38,
        "y": 1
      },
      {
        "name": "W",
        "x": 0,
        "y": 0.58
      },
      {
        "name": "E",
        "x": 0.835,
        "y": 0.59
      },
      {
        "name": "NE",
        "x": 0.835,
        "y": 0
      }
    ]
  },
  {
    "id": "signs-tech/telephone-5",
    "label": "Telephone 5",
    "category": "Ikon Teknologi",
    "width": 36.25,
    "height": 98.58,
    "background": "M 30.73 96.16 L 34.87 94.67 C 34.87 94.67 36.25 94.11 35.97 93.01 L 31.01 75.53 C 31.01 75.53 31 74.26 29.74 74.04 L 25.16 74.5 L 30.73 96.16 Z M 30.73 2.43 L 34.87 3.92 C 34.87 3.92 36.25 4.48 35.97 5.58 L 31.01 23.06 C 31.01 23.06 31 24.33 29.74 24.55 L 25.16 24.09 L 30.73 2.43 Z M 16.83 75.07 C 13.45 75.18 13.54 72.76 13.54 72.76 L 13.53 49.29 L 13.54 25.82 C 13.54 25.82 13.45 23.4 16.83 23.51 L 21.57 23.91 L 27.28 1.2 L 24.34 0.16 C 24.34 0.16 23.91 0 23.26 0.15 C 23.26 0.15 18.69 0.47 8.57 6.04 C 8.57 6.04 7.44 6.65 7.16 7.87 C 7.16 7.87 0 31.5 0.39 49.29 C 0.02 67.08 7.18 90.71 7.18 90.71 C 7.46 91.93 8.59 92.54 8.59 92.54 C 18.71 98.11 23.28 98.43 23.28 98.43 C 23.93 98.58 24.36 98.42 24.36 98.42 L 27.3 97.38 L 21.59 74.67 L 16.83 75.07 Z",
    "foreground": "",
    "connections": [
      {
        "name": "N",
        "x": 0.5,
        "y": 0.015
      },
      {
        "name": "S",
        "x": 0.5,
        "y": 0.985
      },
      {
        "name": "W",
        "x": 0.01,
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
        "y": 0.07
      },
      {
        "name": "SW",
        "x": 0.2,
        "y": 0.93
      },
      {
        "name": "NE",
        "x": 0.995,
        "y": 0.05
      },
      {
        "name": "SE",
        "x": 0.995,
        "y": 0.95
      }
    ]
  },
  {
    "id": "signs-tech/usb",
    "label": "USB",
    "category": "Ikon Teknologi",
    "width": 43.96,
    "height": 98.61,
    "background": "M 21.99 0 L 15.64 10.95 L 20.17 10.95 L 20.17 66.94 L 8.61 56.04 C 7.87 55.12 7.34 53.9 7.31 52.65 C 7.31 47.6 7.31 44.6 7.31 43.5 C 9.45 42.75 10.99 40.74 10.99 38.35 C 10.99 35.33 8.53 32.87 5.49 32.87 C 2.46 32.87 0 35.32 0 38.34 C 0 40.73 1.54 42.74 3.68 43.49 L 3.68 52.54 C 3.68 54.99 5.03 57.56 6.61 59.2 C 6.56 59.15 6.51 59.11 6.61 59.2 C 6.65 59.23 18.87 70.77 18.87 70.77 C 19.61 71.69 20.14 72.91 20.16 74.16 L 20.16 80.49 C 15.96 81.33 12.8 85.02 12.8 89.46 C 12.8 94.51 16.91 98.61 21.98 98.61 C 27.05 98.61 31.16 94.52 31.16 89.46 C 31.16 85.03 28 81.33 23.79 80.49 L 23.79 74.27 C 23.79 74.25 23.79 74.24 23.79 74.22 L 23.79 60.45 C 23.82 59.2 24.34 57.99 25.09 57.07 C 25.09 57.07 37.31 45.54 37.35 45.51 C 37.45 45.42 37.39 45.46 37.35 45.51 C 38.93 43.87 40.28 41.3 40.28 38.85 L 40.28 30.13 L 43.96 30.13 L 43.96 19.17 L 32.97 19.17 L 32.97 30.13 L 36.65 30.13 C 36.65 30.13 36.64 32.43 36.64 38.95 C 36.61 40.2 36.09 41.42 35.34 42.34 L 23.8 53.25 L 23.8 10.95 L 28.34 10.95 L 21.99 0 Z",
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
        "x": 0.085,
        "y": 0.5
      },
      {
        "name": "E",
        "x": 0.75,
        "y": 0.5
      },
      {
        "name": "NW",
        "x": 0.12,
        "y": 0.335
      },
      {
        "name": "NE",
        "x": 0.88,
        "y": 0.195
      }
    ]
  },
  {
    "id": "signs-tech/video-camera",
    "label": "Video Camera",
    "category": "Ikon Teknologi",
    "width": 98.75,
    "height": 40.22,
    "background": "M 74.4 20.11 L 74.4 40.22 L 0 40.22 L 0 0 L 74.4 0 Z",
    "foreground": "M 74.4 20.11 L 98.75 36.71 L 98.75 20.11 L 98.75 3.51 Z",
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
        "name": "SW",
        "x": 0,
        "y": 1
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
    "id": "signs-tech/washing-machine",
    "label": "Washing Machine",
    "category": "Ikon Teknologi",
    "width": 75.94,
    "height": 98.33,
    "background": "M 11.39 11.22 C 13.49 11.22 15.15 9.53 15.15 7.48 C 15.15 5.44 13.49 3.77 11.39 3.77 C 9.3 3.77 7.62 5.44 7.62 7.48 C 7.61 9.54 9.3 11.22 11.39 11.22 M 22.47 11.22 C 24.56 11.22 26.24 9.53 26.24 7.48 C 26.24 5.44 24.55 3.77 22.47 3.77 C 20.4 3.77 18.71 5.44 18.71 7.48 C 18.71 9.54 20.4 11.22 22.47 11.22 M 72.49 0 C 74.4 0 75.94 1.51 75.94 3.37 L 75.94 14.92 L 0.18 14.92 L 0.18 3.39 C 0.18 1.53 1.73 0.01 3.61 0.01 L 72.49 0 Z M 37.47 81.29 C 50.96 81.29 61.87 70.56 61.87 57.3 C 61.87 44.05 50.95 33.3 37.47 33.3 C 24 33.3 13.08 44.05 13.08 57.3 C 13.08 70.56 24 81.29 37.47 81.29 M 0 98.3 L 0 23.52 C 0 21.66 1.53 20.15 3.43 20.15 L 72.32 20.15 C 74.21 20.15 75.75 21.66 75.75 23.52 L 75.75 98.33 L 0 98.3 Z M 57.25 51.17 C 57.75 52.92 58.02 54.76 58.02 56.68 C 58.02 67.8 48.82 76.82 37.5 76.82 C 26.17 76.82 16.99 67.8 16.99 56.68 C 16.99 54.6 17.31 52.62 17.87 50.74 L 17.87 50.78 C 19.19 52.18 21.05 53.05 23.15 53.05 C 24.97 53.05 26.61 52.41 27.88 51.3 L 27.85 51.3 C 29.13 52.41 30.79 53.05 32.6 53.05 C 34.48 53.05 36.19 52.36 37.46 51.16 L 37.46 51.19 C 38.73 52.36 40.43 53.05 42.34 53.05 C 44.28 53.05 46.06 52.3 47.31 51.07 L 47.31 51.1 C 48.6 52.34 50.35 53.06 52.29 53.06 C 54.17 53.06 55.92 52.34 57.21 51.14 L 57.25 51.17 Z",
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
        "x": 0.01,
        "y": 0.01
      },
      {
        "name": "SW",
        "x": 0,
        "y": 1
      },
      {
        "name": "NE",
        "x": 0.99,
        "y": 0.01
      },
      {
        "name": "SE",
        "x": 1,
        "y": 1
      }
    ]
  },
  {
    "id": "office-clouds/azure",
    "label": "Azure",
    "category": "Cloud & Server",
    "width": 103.05,
    "height": 66.28,
    "background": "",
    "foreground": "M 15.72 46.78 A 18 18 0 0 1 2.52 36.38 A 17 17 0 0 1 6.42 17.98 A 15 15 0 0 1 19.02 13.38 A 22 22 0 0 1 36.72 0.58 A 20 20 0 0 1 55.32 10.08 A 20 20 0 0 0 50.52 11.78 A 16 16 0 0 0 37.72 5.48 A 15 15 0 0 0 26.12 11.68 A 15 15 0 0 0 23.12 18.38 L 15.72 18.38 A 12 12 0 0 0 6.32 29.28 A 12 12 0 0 0 16.72 41.58 L 55.62 41.58 A 6.5 6.5 0 1 1 55.62 46.78 Z M 26.12 37.58 A 18 18 0 0 1 39.02 30.18 A 22 22 0 0 1 49.02 15.78 A 22 22 0 0 1 69.72 13.88 A 22 22 0 0 1 81.92 24.78 A 22 22 0 0 1 99.12 34.28 A 22 22 0 0 1 100.02 54.58 A 22 22 0 0 1 83.52 66.08 L 38.72 66.28 A 18 18 0 0 1 26.92 59.78 A 18 18 0 0 1 22.92 50.58 L 53.52 50.58 A 10.3 10.3 0 1 0 53.52 37.58 Z"
  },
  {
    "id": "office-clouds/cloud",
    "label": "Cloud",
    "category": "Cloud & Server",
    "width": 93.67,
    "height": 55.31,
    "background": "",
    "foreground": "M 12.15 55.31 A 16 16 0 0 1 0.35 39.11 A 15.5 15.5 0 0 1 16.05 23.71 A 13 13 0 0 1 29.15 17.91 A 19.5 19.5 0 0 1 37.15 3.61 A 16 16 0 0 1 51.15 1.51 A 18 18 0 0 1 61.45 10.11 A 15 15 0 0 1 74.15 9.71 A 16 16 0 0 1 83.55 19.41 A 18 18 0 0 1 84.75 28.31 A 15 15 0 0 1 91.35 46.11 A 14 14 0 0 1 80.15 55.31 L 70.15 55.31 Z M 80.15 51.61 A 10 10 0 0 0 87.95 43.91 A 11 11 0 0 0 80.55 30.11 A 15 15 0 0 0 79.15 18.91 A 12 12 0 0 0 65.95 12.41 A 25 25 0 0 0 59.75 15.11 A 30 30 0 0 0 55.95 8.81 A 13 14 0 0 0 46.15 4.31 A 13 13 0 0 0 35.95 9.91 A 15 15 0 0 0 33.05 17.31 L 32.85 22.41 L 27.95 21.51 A 10 10 0 0 0 21.95 23.01 A 12 12 0 0 0 18.05 27.81 A 12 12 0 0 0 8.95 29.51 A 13 13 0 0 0 4.35 42.31 A 12 12 0 0 0 13.85 51.61 Z"
  },
  {
    "id": "office-clouds/cloud-disaster",
    "label": "Cloud Disaster",
    "category": "Cloud & Server",
    "width": 93.49,
    "height": 73.7,
    "background": "",
    "foreground": "M 44.39 55.8 L 14.19 55.8 A 15 15 0 0 1 2.19 46.9 A 17 17 0 0 1 3.29 31.3 A 15 15 0 0 1 16.59 24.2 A 13 13 0 0 1 29.79 18.3 A 19 19 0 0 1 35.19 6 A 17 17 0 0 1 53.49 2.6 A 17 17 0 0 1 61.79 10.5 A 16 16 0 0 1 74.99 10.2 A 16 16 0 0 1 83.19 18.1 A 17 17 0 0 1 85.09 28.6 A 15 15 0 0 1 92.29 44.4 A 14 14 0 0 1 85.09 54.3 L 83.39 50.9 A 10 10 0 0 0 88.39 44.2 A 11 11 0 0 0 81.09 30.7 A 15 15 0 0 0 79.09 18.7 A 12 12 0 0 0 69.69 12.7 A 12 12 0 0 0 64.89 13.3 L 60.09 15.5 L 56.99 9.8 A 15 15 0 0 0 49.89 5 A 13 13 0 0 0 40.79 6.4 A 15 15 0 0 0 33.49 17.7 L 33.19 22.8 L 28.29 21.9 A 10 10 0 0 0 21.99 23.8 A 15 15 0 0 0 18.49 28.3 A 11 11 0 0 0 7.39 31.9 A 13 13 0 0 0 5.79 45.6 A 11 11 0 0 0 15.19 52.1 L 46.49 52.1 Z M 63.39 29 A 1.9 1.9 0 0 1 66.89 29 L 89.69 70.9 A 1.9 1.9 0 0 1 88.29 73.7 L 41.89 73.7 A 1.9 1.9 0 0 1 40.49 70.9 Z M 62.99 40.5 L 63.39 59.1 L 66.99 59.1 L 67.29 40.5 Z M 65.29 62.1 A 2.5 2.5 0 0 0 62.49 64.6 A 2.5 2.5 0 0 0 65.29 67.1 A 2.5 2.5 0 0 0 67.89 64.6 A 2.5 2.5 0 0 0 65.29 62.1 Z"
  },
  {
    "id": "office-clouds/cloud-exchange-online",
    "label": "Cloud Exchange Online",
    "category": "Cloud & Server",
    "width": 99.92,
    "height": 61.1,
    "background": "",
    "foreground": "M 13.12 61.1 A 16 16 0 0 1 0.42 46.7 A 16 16 0 0 1 16.12 29.2 A 14 14 0 0 1 29.42 23.5 A 15 18 0 0 1 37.22 9.2 A 16 16 0 0 1 53.72 8.2 L 53.72 12.9 A 16 25 0 0 0 49.12 10.4 A 14 15 0 0 0 37.12 14.2 A 15 15 0 0 0 33.12 22.7 L 32.92 28 L 27.12 27 A 10 10 0 0 0 20.62 29.7 A 12 12 0 0 0 18.02 33.4 A 11 11 0 0 0 6.12 38.2 A 13 13 0 0 0 5.42 50.9 A 12 12 0 0 0 14.32 57.2 L 80.12 57.2 A 10.8 10.8 0 0 0 88.02 43.6 A 10.8 10.8 0 0 0 85.52 39.4 L 85.52 38 L 89.22 38 A 15 15 0 0 1 90.42 53.7 A 15 15 0 0 1 90.42 53.7 A 15 15 0 0 1 79.82 61.1 Z M 57.62 36.9 L 57.62 3.7 L 81.72 0 L 81.72 7.5 L 99.92 7.5 L 99.92 34.2 L 81.72 34.2 L 81.72 40.5 Z M 65.92 28.7 L 73.62 29.4 L 73.62 26.1 L 68.72 25.9 L 68.72 22.2 L 72.92 22.4 L 72.92 19.2 L 68.62 19.2 L 68.62 15.6 L 72.92 15.5 L 72.92 12.3 L 65.92 12.9 Z M 81.62 32.4 L 99.02 32.4 L 99.02 9.4 L 81.62 9.4 L 81.62 11.4 L 84.52 11.4 L 86.82 13.5 L 85.72 15.1 L 84.52 13.9 L 81.62 13.9 L 81.62 18.2 L 86.02 22.4 L 85.62 22.9 L 81.62 20.6 L 81.62 27.9 L 83.62 27.9 L 89.02 22.4 L 89.42 22.9 A 30 30 0 0 1 84.02 30.4 L 81.62 30.4 Z M 88.72 27.7 L 89.52 26.6 L 90.72 27.7 L 94.52 27.7 L 94.52 24.5 L 89.32 19.4 L 89.62 19 A 30 30 0 0 1 96.92 24.4 L 96.92 30.4 L 90.92 30.4 L 88.42 28.1 Z M 85.62 18.9 A 30 30 0 0 1 91.02 11.4 L 97.02 11.5 L 97.02 17.6 L 94.72 20.1 L 93.32 19 L 94.52 17.6 L 94.52 14 L 91.42 14 L 86.12 19.3 Z"
  },
  {
    "id": "office-clouds/cloud-service-request",
    "label": "Cloud Service Request",
    "category": "Cloud & Server",
    "width": 101.74,
    "height": 79.81,
    "background": "",
    "foreground": "M 57.46 58.28 A 19 19 0 0 1 57.56 51.28 L 51.66 48.88 A 2 2 0 0 1 51.46 47.18 L 53.56 42.28 A 2 2 0 0 1 54.96 41.58 L 60.76 43.98 A 19 19 0 0 1 65.56 38.88 L 63.16 33.18 A 2 2 0 0 1 64.16 31.78 L 69.16 29.68 A 2 2 0 0 1 70.66 30.28 L 72.86 35.68 A 19 19 0 0 1 79.76 35.78 L 82.06 30.38 A 2 2 0 0 1 83.76 29.58 L 89.06 31.68 A 2 2 0 0 1 89.56 33.18 L 87.36 38.98 A 19 19 0 0 1 92.36 43.78 L 97.76 41.68 A 2 2 0 0 1 99.46 42.38 L 101.56 47.28 A 2 2 0 0 1 101.06 49.08 L 95.46 51.28 A 19 19 0 0 1 95.46 58.28 L 101.06 60.48 A 2 2 0 0 1 101.66 62.18 L 99.66 66.88 A 2 2 0 0 1 97.76 67.48 L 92.66 65.18 A 19 19 0 0 1 87.36 70.38 L 89.56 75.78 A 2 2 0 0 1 89.26 77.48 L 83.96 79.78 A 2 2 0 0 1 82.26 78.98 L 79.96 73.68 A 19 19 0 0 1 73.16 73.68 L 70.86 78.78 A 2 2 0 0 1 69.16 79.78 L 63.96 77.68 A 2 2 0 0 1 63.56 75.48 L 65.76 70.88 A 19 19 0 0 1 60.56 65.78 L 55.46 67.78 A 2 2 0 0 1 53.66 67.38 L 51.56 62.48 A 2 2 0 0 1 52.46 60.28 Z M 77.06 67.98 A 13.5 13.5 0 0 0 89.86 55.48 A 13.5 13.5 0 0 0 76.96 41.48 A 13.5 13.5 0 0 0 63.16 55.48 A 13.5 13.5 0 0 0 76.96 67.98 Z M 2.86 47.48 A 16 16 0 0 1 2.86 31.48 A 15 15 0 0 1 16.56 23.78 A 13 13 0 0 1 29.56 17.98 A 19 19 0 0 1 34.36 6.68 A 17 17 0 0 1 50.46 1.18 A 16 16 0 0 1 61.66 10.18 A 16 16 0 0 1 74.16 9.48 A 17 17 0 0 1 82.96 17.78 A 18 18 0 0 1 84.96 26.18 A 5 5 0 0 0 81.36 26.28 A 14 14 0 0 0 78.56 17.48 A 13 13 0 0 0 68.66 12.08 A 20 20 0 0 0 59.96 15.08 L 56.96 9.48 A 15 15 0 0 0 47.96 4.38 A 13 13 0 0 0 37.06 8.98 A 14 14 0 0 0 33.56 16.48 A 40 40 0 0 0 33.16 22.38 L 28.56 21.48 A 10 11 0 0 0 18.56 27.78 A 12 12 0 0 0 8.96 29.78 A 13 13 0 0 0 4.46 39.78 A 12 12 0 0 0 7.46 47.48 L 2.86 47.48 Z M 2.96 51.48 L 36.16 51.48 L 25.06 40.08 L 33.76 40.08 L 50.26 55.28 L 35.16 70.48 L 25.06 70.48 L 36.36 59.08 L 3.26 58.98 L 2.96 51.48 Z"
  },
  {
    "id": "office-clouds/cloud-sharepoint",
    "label": "Cloud SharePoint",
    "category": "Cloud & Server",
    "width": 101.08,
    "height": 60.9,
    "background": "",
    "foreground": "M 13.12 60.9 A 16 16 0 0 1 0.42 46.5 A 16 16 0 0 1 16.12 29 A 14 14 0 0 1 29.42 23.3 A 15 18 0 0 1 37.22 9 A 16 16 0 0 1 55.12 8.7 L 55.12 13.5 A 16 25 0 0 0 49.12 10.2 A 14 15 0 0 0 37.12 14 A 15 15 0 0 0 33.12 22.5 L 32.92 27.8 L 27.12 26.8 A 10 10 0 0 0 20.62 29.5 A 12 12 0 0 0 18.02 33.2 A 11 11 0 0 0 6.12 38 A 13 13 0 0 0 5.42 50.7 A 12 12 0 0 0 14.32 57 L 80.12 57 A 10.8 10.8 0 0 0 88.02 43.4 A 10.8 10.8 0 0 0 85.52 39.2 L 85.52 37.8 L 89.22 37.8 A 15 15 0 0 1 90.42 53.5 A 15 15 0 0 1 90.42 53.5 A 15 15 0 0 1 79.82 60.9 Z M 58.92 36.6 L 58.92 3.5 L 83.02 0 L 83.02 40.3 Z M 66.52 26.4 A 7 7 0 0 0 70.82 27.5 A 5 5 0 0 0 74.72 25.6 A 5 5 0 0 0 74.72 20.4 A 10 10 0 0 0 71.32 17.7 A 5 5 0 0 1 69.92 16.6 A 2 2 0 0 1 70.12 14 A 3 3 0 0 1 72.72 13.9 L 74.72 14.7 L 74.72 11.3 A 15 15 0 0 0 71.52 11.1 A 7 7 0 0 0 68.12 12.3 A 5 5 0 0 0 66.72 14.7 A 5 5 0 0 0 66.92 18 A 7 7 0 0 0 68.92 20.3 L 71.42 21.8 A 2 2 0 0 1 71.92 23.9 A 2 2 0 0 1 69.82 24.7 A 7 7 0 0 1 66.52 23.2 Z M 84.52 27.5 A 4 4 0 0 1 89.32 28.4 A 9 9 0 0 0 94.32 23.3 A 4 4 0 0 1 94.42 17.3 A 9 9 0 0 0 89.42 12.3 A 4 4 0 0 1 84.52 13 L 84.52 6 A 4 4 0 0 1 90.12 10.3 A 11 11 0 0 1 96.12 16.2 A 4.1 4.1 0 1 1 96.12 24.3 A 11 11 0 0 1 90.32 30.3 A 4 4 0 0 1 84.52 34.5 Z"
  },
  {
    "id": "office-clouds/office-365",
    "label": "Office 365",
    "category": "Cloud & Server",
    "width": 100.02,
    "height": 62.4,
    "background": "",
    "foreground": "M 13.12 62.4 A 16 16 0 0 1 0.42 48 A 16 16 0 0 1 16.12 30.5 A 14 14 0 0 1 29.42 24.8 A 15 18 0 0 1 37.22 10.5 A 16 16 0 0 1 54.12 9.5 A 17 17 0 0 1 61.62 17.5 L 61.62 21.4 L 59.92 22.2 A 16 25 0 0 0 49.12 11.5 A 14 15 0 0 0 37.12 15.5 A 15 15 0 0 0 33.12 24 L 32.92 29.3 L 27.12 28.3 A 10 10 0 0 0 20.62 31 A 12 12 0 0 0 18.02 34.7 A 11 11 0 0 0 6.12 39.5 A 13 13 0 0 0 5.42 52.2 A 12 12 0 0 0 14.32 58.5 L 80.12 58.5 A 10.8 10.8 0 0 0 88.02 44.9 L 91.82 43.8 A 15 15 0 0 1 90.42 55 A 15 15 0 0 1 79.82 62.4 Z M 65.42 33.2 L 65.42 8.2 L 87.92 0 L 100.02 3.3 L 100.02 37.9 L 87.92 40.9 L 66.12 33.4 L 88.52 36.3 L 88.52 6.1 L 73.12 9.8 L 73.12 30.2 Z"
  },
  {
    "id": "office-clouds/online-backup",
    "label": "Online Backup",
    "category": "Cloud & Server",
    "width": 93.67,
    "height": 101.41,
    "background": "",
    "foreground": "M 12.15 55.31 A 16 16 0 0 1 0.35 39.11 A 15.5 15.5 0 0 1 16.05 23.71 A 13 13 0 0 1 29.15 17.91 A 19.5 19.5 0 0 1 37.15 3.61 A 16 16 0 0 1 51.15 1.51 A 18 18 0 0 1 61.45 10.11 A 15 15 0 0 1 74.15 9.71 A 16 16 0 0 1 83.55 19.41 A 18 18 0 0 1 84.75 28.31 A 15 15 0 0 1 91.35 46.11 A 14 14 0 0 1 80.15 55.31 L 70.15 55.31 Z M 80.15 51.61 A 10 10 0 0 0 87.95 43.91 A 11 11 0 0 0 80.55 30.11 A 15 15 0 0 0 79.15 18.91 A 12 12 0 0 0 65.95 12.41 A 25 25 0 0 0 59.75 15.11 A 30 30 0 0 0 55.95 8.81 A 13 14 0 0 0 46.15 4.31 A 13 13 0 0 0 35.95 9.91 A 15 15 0 0 0 33.05 17.31 L 32.85 22.41 L 27.95 21.51 A 10 10 0 0 0 21.95 23.01 A 12 12 0 0 0 18.05 27.81 A 12 12 0 0 0 8.95 29.51 A 13 13 0 0 0 4.35 42.31 A 12 12 0 0 0 13.85 51.61 Z M 29.75 75.91 L 47.65 58.21 L 65.55 76.01 L 65.55 86.31 L 51.35 71.81 L 51.35 101.41 L 43.85 101.41 L 43.85 71.91 L 29.75 86.11 Z"
  },
  {
    "id": "office-clouds/online-user",
    "label": "Online User",
    "category": "Cloud & Server",
    "width": 93.13,
    "height": 74.21,
    "background": "",
    "foreground": "M 13.31 56.01 A 15 15 0 0 1 1.91 45.61 A 16 16 0 0 1 4.21 30.31 A 15 15 0 0 1 16.91 24.21 A 13 13 0 0 1 30.01 18.51 A 19 19 0 0 1 35.51 6.21 A 16 16 0 0 1 53.31 2.61 A 16 16 0 0 1 62.01 10.71 A 15 15 0 0 1 76.61 11.01 A 17 17 0 0 1 85.11 22.11 A 15 15 0 0 1 85.51 28.61 A 15 15 0 0 1 93.01 41.91 A 15 15 0 0 1 86.21 54.11 A 15 15 0 0 0 83.81 51.11 A 11 11 0 0 0 89.11 41.31 A 11 11 0 0 0 85.81 33.61 A 20 20 0 0 0 81.51 30.81 A 17 17 0 0 0 81.41 22.51 A 15 15 0 0 0 74.11 14.01 A 12 12 0 0 0 66.11 13.21 A 30 30 0 0 0 60.51 15.71 L 57.71 10.61 A 15 15 0 0 0 49.91 5.21 A 13 13 0 0 0 38.11 8.81 A 15 15 0 0 0 33.71 17.41 L 33.51 23.01 L 29.01 22.11 A 9 9 0 0 0 20.61 25.51 L 18.71 28.21 A 20 20 0 0 0 13.61 28.31 A 12 12 0 0 0 5.31 36.51 A 13 13 0 0 0 6.31 46.51 A 11 11 0 0 0 14.51 52.21 L 41.91 52.21 A 15 15 0 0 0 39.91 56.01 Z M 52.51 36.81 A 11 12 0 0 1 63.31 24.81 A 11 12 0 0 1 74.31 35.81 A 11 12 0 0 1 63.31 49.31 A 11 12 0 0 1 52.51 36.81 Z M 41.01 74.21 A 100 100 0 0 1 43.31 58.11 A 8 8 0 0 1 46.21 53.71 A 30 30 0 0 1 51.91 50.61 A 2 2 0 0 1 54.41 50.81 A 11 8 0.07 0 0 72.61 50.81 A 2 2 0 0 1 75.01 50.61 A 20 20 0 0 1 80.51 53.61 A 8 8 0 0 1 83.71 58.51 A 100 100 0 0 1 86.11 74.21 Z"
  },
  {
    "id": "office-clouds/private-cloud",
    "label": "Private Cloud",
    "category": "Cloud & Server",
    "width": 54.51,
    "height": 33.07,
    "background": "",
    "foreground": "M 8.73 33.07 C 4 33.07 0.03 28.94 0.03 23.71 C 0 19.12 3.5 14.12 9.26 14.32 C 10.69 12.1 13.91 10.23 16.98 10.94 C 17.22 6.79 20.03 2.19 25.08 1.03 C 30.13 0 34.03 2.9 35.96 6.44 C 39.86 4.44 44.29 5.72 46.78 8.38 C 49.17 10.85 50 14.17 49.69 17.02 C 52.49 18.49 54.51 22.04 53.93 25.95 C 53.34 29.49 50.8 32.58 46.73 33.07 Z"
  },
  {
    "id": "office-clouds/public-cloud",
    "label": "Public Cloud",
    "category": "Cloud & Server",
    "width": 101.53,
    "height": 81.31,
    "background": "",
    "foreground": "M 54.49 55.8 L 14.19 55.8 A 15 15 0 0 1 2.19 46.9 A 17 17 0 0 1 3.29 31.3 A 15 15 0 0 1 16.59 24.2 A 13 13 0 0 1 29.79 18.3 A 19 19 0 0 1 35.19 6 A 17 17 0 0 1 53.49 2.6 A 17 17 0 0 1 61.79 10.5 A 16 16 0 0 1 74.99 10.2 A 16 16 0 0 1 83.19 18.1 A 17 17 0 0 1 85.09 28.6 A 15 15 0 0 1 90.69 34.3 L 86.09 34.3 A 11 11 0 0 0 81.09 30.7 A 15 15 0 0 0 79.09 18.7 A 12 12 0 0 0 69.69 12.7 A 12 12 0 0 0 64.89 13.3 L 60.09 15.5 L 56.99 9.8 A 15 15 0 0 0 49.89 5 A 13 13 0 0 0 40.79 6.4 A 15 15 0 0 0 33.49 17.7 L 33.19 22.8 L 28.29 21.9 A 10 10 0 0 0 21.99 23.8 A 15 15 0 0 0 18.49 28.3 A 11 11 0 0 0 7.39 31.9 A 13 13 0 0 0 5.79 45.6 A 11 11 0 0 0 15.19 52.1 L 54.49 52.1 Z M 58.19 42 A 3.5 3.5 0 0 1 61.69 38.1 L 97.99 38.1 A 3.5 3.5 0 0 1 101.39 41.5 L 101.39 77.3 A 3.5 3.5 0 0 1 97.99 81.3 L 61.69 81.3 A 3.5 3.5 0 0 1 58.19 77.3 Z M 65.89 59.5 A 14 14 0 0 0 80.69 73.8 A 14 14 0 0 0 93.89 59.5 A 14 14 0 0 0 80.69 45.7 A 14 14 0 0 0 65.89 59.5 Z M 68.49 58.7 A 2 2 0 0 1 67.69 56 A 13 13 0 0 1 75.09 47.9 A 3 3 0 0 1 76.09 49.4 A 2 3 0 0 0 78.49 49.1 A 2 2 0 0 1 81.19 48.8 A 4 4 0 0 1 81.29 52.4 A 3 3 0 0 0 79.19 52.9 A 3 3 0 0 1 77.69 54.1 A 2 2 0 0 0 76.29 54.8 A 5 5 0 0 0 75.39 56.5 A 5 5 0 0 0 75.39 58.3 L 75.89 59.8 A 3 3 0 0 1 73.69 58 A 1 1 0 0 0 72.99 57.1 A 1.5 1.5 0 0 0 71.29 58 A 5 5 0 0 0 72.89 60.5 A 15 15 0 0 0 75.39 62.8 A 20 20 0 0 1 79.99 62.8 A 3 3 0 0 1 81.29 64.9 A 5 5 0 0 1 80.59 67.1 A 5 5 0 0 0 79.59 69.3 A 15 15 0 0 1 78.59 72.3 A 15 15 0 0 1 75.89 71.8 A 12 12 0 0 1 72.39 69.9 A 12 12 0 0 1 69.29 66.5 A 5 5 0 0 1 68.79 64 A 6 6 0 0 1 72.29 62.4 L 70.19 60.6 Z M 90.39 66.7 A 6 6 0 0 1 88.09 62.3 A 15 15 0 0 1 84.49 61 A 2 2 0 0 1 83.29 58.5 A 7 7 0 0 1 85.99 55.1 L 88.69 53 L 85.99 53 A 1.5 1.5 0 0 1 84.99 51.2 A 12 12 0 0 1 86.69 49 A 13 13 0 0 1 90.39 66.7 Z"
  },
  {
    "id": "office-clouds/public-im-cloud-service",
    "label": "Public IM Cloud Service",
    "category": "Cloud & Server",
    "width": 102.47,
    "height": 99.17,
    "background": "",
    "foreground": "M 49.29 78.24 L 14.19 78.24 A 15 15 0 0 1 2.19 69.34 A 17 17 0 0 1 3.29 53.74 A 15 15 0 0 1 16.59 46.64 A 13 13 0 0 1 29.79 40.74 A 19 19 0 0 1 35.19 28.44 A 17 17 0 0 1 50.89 24.24 L 50.89 27.54 A 13 13 0 0 0 40.79 28.84 A 15 15 0 0 0 33.49 40.14 L 33.19 45.24 L 28.29 44.34 A 10 10 0 0 0 21.99 46.24 A 15 15 0 0 0 18.49 50.74 A 11 11 0 0 0 7.39 54.34 A 13 13 0 0 0 5.79 68.04 A 11 11 0 0 0 15.19 74.54 L 54.49 74.54 L 54.49 75.14 L 51.69 76.24 A 5 5 0 0 0 49.29 78.24 Z M 54.69 2.34 A 3 3 0 0 1 57.69 0.04 L 98.09 0.04 A 3 3 0 0 1 101.09 3.04 L 101.09 32.34 A 3.2 3.2 0 0 1 98.09 34.84 L 88.69 34.84 L 77.69 48.34 L 77.99 34.84 L 57.69 34.84 A 3 3 0 0 1 54.69 32.34 Z M 65.79 16.84 A 12 12 0 0 0 78.79 29.34 A 12.23 12.23 0 0 0 90.29 16.84 A 12 12 0 0 0 78.79 4.74 A 12 12 0 0 0 65.79 16.84 Z M 68.09 16.14 A 1.7 1.7 0 0 1 67.39 13.74 A 11 11 0 0 1 73.89 6.64 A 2.6 2.6 0 0 1 74.79 8.04 A 1.7 2.6 0 0 0 76.89 7.74 A 2 2 0 0 1 79.19 7.44 A 3.49 3.49 0 0 1 79.29 10.64 A 2.6 2.6 0 0 0 77.49 11.04 A 2.6 2.6 0 0 1 76.09 12.14 A 1.7 1.7 0 0 0 74.89 12.74 A 4.4 4.4 0 0 0 74.09 14.24 A 4.4 4.4 0 0 0 74.09 15.74 L 74.59 17.04 A 2.6 2.6 0 0 1 72.69 15.54 A 0.87 0.87 0 0 0 71.99 14.74 A 1.3 1.3 0 0 0 70.59 15.54 A 4.37 4.37 0 0 0 71.99 17.74 A 13.1 13.1 0 0 0 74.09 19.74 A 17.5 17.5 0 0 1 78.19 19.74 A 2.6 2.6 0 0 1 79.29 21.54 A 4.4 4.4 0 0 1 78.59 23.44 A 4.4 4.4 0 0 0 77.79 25.34 A 13.1 13.1 0 0 1 76.89 28.04 A 13.1 13.1 0 0 1 74.59 27.54 A 10.5 10.5 0 0 1 71.49 25.94 A 10.5 10.5 0 0 1 68.79 22.94 A 4.4 4.4 0 0 1 68.39 20.74 A 5.2 5.2 0 0 1 71.39 19.34 L 69.59 17.74 Z M 87.19 23.14 A 5.2 5.2 0 0 1 85.19 19.24 A 13.1 13.1 0 0 1 82.09 18.14 A 1.7 1.7 0 0 1 80.99 15.94 A 6.1 6.1 0 0 1 83.39 12.94 L 85.79 11.14 L 83.39 11.14 A 1.3 1.3 0 0 1 82.49 9.54 A 10.5 10.5 0 0 1 83.99 7.64 A 11.4 11.4 0 0 1 87.19 23.14 Z M 58.19 77.64 A 19 19 0 0 1 58.29 70.64 L 52.39 68.24 A 2 2 0 0 1 52.19 66.54 L 54.29 61.64 A 2 2 0 0 1 55.69 60.94 L 61.49 63.34 A 19 19 0 0 1 66.29 58.24 L 63.89 52.54 A 2 2 0 0 1 64.89 51.14 L 69.89 49.04 A 2 2 0 0 1 71.39 49.64 L 73.59 55.04 A 19 19 0 0 1 80.49 55.14 L 82.79 49.74 A 2 2 0 0 1 84.49 48.94 L 89.79 51.04 A 2 2 0 0 1 90.29 52.54 L 88.09 58.34 A 19 19 0 0 1 93.09 63.14 L 98.49 61.04 A 2 2 0 0 1 100.19 61.74 L 102.29 66.64 A 2 2 0 0 1 101.79 68.44 L 96.19 70.64 A 19 19 0 0 1 96.19 77.64 L 101.79 79.84 A 2 2 0 0 1 102.39 81.54 L 100.39 86.24 A 2 2 0 0 1 98.49 86.84 L 93.39 84.54 A 19 19 0 0 1 88.09 89.74 L 90.29 95.14 A 2 2 0 0 1 89.99 96.84 L 84.69 99.14 A 2 2 0 0 1 82.99 98.34 L 80.69 93.04 A 19 19 0 0 1 73.89 93.04 L 71.59 98.14 A 2 2 0 0 1 69.89 99.14 L 64.69 97.04 A 2 2 0 0 1 64.29 94.84 L 66.49 90.24 A 19 19 0 0 1 61.29 85.14 L 56.19 87.14 A 2 2 0 0 1 54.39 86.74 L 52.29 81.84 A 2 2 0 0 1 53.19 79.64 Z M 77.79 87.34 A 13.5 13.5 0 0 0 90.59 74.84 A 13.5 13.5 0 0 0 77.69 60.84 A 13.5 13.5 0 0 0 63.89 74.84 A 13.5 13.5 0 0 0 77.69 87.34 Z"
  }
];
