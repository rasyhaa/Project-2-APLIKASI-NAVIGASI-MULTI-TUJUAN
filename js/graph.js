/**
 * ============================================================================
 * GRAPH.JS — Struktur Data Graf & Perhitungan Jarak (Haversine + Matrix)
 * ============================================================================
 * File ini khusus berisi logika dasar Struktur Data Graf:
 * 1. Menghitung jarak fisik antara dua titik koordinat (Latitude, Longitude)
 *    menggunakan rumus Haversine (dalam satuan Kilometer).
 * 2. Menyusun Adjacency Matrix (Matriks Ketetanggaan) yang menyimpan jarak
 *    antar semua titik (Node/Vertex).
 * ============================================================================
 */

const GraphUtils = {
  /**
   * Menghitung jarak garis lengkung permukaan bumi antara 2 koordinat (km).
   * @param {number} lat1 - Latitude titik A
   * @param {number} lon1 - Longitude titik A
   * @param {number} lat2 - Latitude titik B
   * @param {number} lon2 - Longitude titik B
   * @returns {number} Jarak dalam Kilometer
   */
  haversineDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Jari-jari bumi dalam km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  },

  /**
   * Menghitung jarak antara dua objek titik (node) yang punya .lat dan .lng
   */
  getDistanceBetween(nodeA, nodeB) {
    return this.haversineDistance(nodeA.lat, nodeA.lng, nodeB.lat, nodeB.lng);
  },

  /**
   * Membentuk Adjacency Matrix (array 2 dimensi ukuran N x N).
   * matrix[i][j] = jarak dari titik ke-i menuju titik ke-j.
   */
  buildAdjacencyMatrix(points) {
    const n = points.length;
    const matrix = [];

    for (let i = 0; i < n; i++) {
      const row = [];
      for (let j = 0; j < n; j++) {
        if (i === j) {
          row.push(0);
        } else {
          row.push(this.getDistanceBetween(points[i], points[j]));
        }
      }
      matrix.push(row);
    }

    return matrix;
  }
};
