/**
 * ============================================================================
 * ALGORITHMS.JS — Dua Metode Rute (Sesuai Urutan & Otomatis Greedy)
 * ============================================================================
 * File ini khusus berisi algoritma untuk menentukan urutan kunjungan titik:
 * 1. solveSequentialOrder():
 *    Sesuai Urutan — Titik tujuan dikunjungi persis sesuai urutan yang
 *    dimasukkan pengguna (P1 -> P2 -> P3 -> ...).
 * 2. solveGreedyNearestNeighbor():
 *    Otomatis (Greedy Algorithm) — Urutan input diabaikan. Dari posisi saat
 *    ini, aplikasi selalu memilih tujuan paling dekat yang belum dikunjungi,
 *    lalu mengulanginya sampai semua tujuan dikunjungi.
 * ============================================================================
 */

const RouteAlgorithms = {
  /**
   * CARA 1: SESUAI URUTAN (Sequential / Urutan Input Pengguna)
   * Kompleksitas Waktu: O(N)
   */
  solveSequentialOrder(points, returnToStart = false) {
    const path = [...points];
    if (returnToStart && points.length > 1) {
      path.push(points[0]);
    }

    const { segments, totalDistanceKm } = this.buildSegmentDetails(points, path);
    const logs = [];

    logs.push({
      step: 1,
      title: `Titik Awal: P1 (${points[0].name})`,
      desc: `Menggunakan mode <strong>Sesuai Urutan</strong>. Seluruh titik tujuan dikunjungi sesuai urutan input pengguna.`,
      isDecision: false
    });

    segments.forEach((seg, idx) => {
      logs.push({
        step: idx + 2,
        title: `Ruas ${seg.ruasNum}: P${seg.fromNum} (${seg.fromPoint.name}) &rarr; P${seg.toNum} (${seg.toPoint.name})`,
        desc: `Jarak ruas ini: <strong>${seg.distanceKm.toFixed(2)} km</strong>`,
        isDecision: true
      });
    });

    return { path, segments, totalDistanceKm, logs };
  },

  /**
   * CARA 2: OTOMATIS (GREEDY ALGORITHM / NEAREST NEIGHBOR)
   * Urutan input tujuan diabaikan; selalu pilih yang terdekat dulu.
   * Kompleksitas Waktu: O(N^2)
   */
  solveGreedyNearestNeighbor(points, returnToStart = false) {
    const logs = [];
    const path = [];

    const startNode = points[0];
    path.push(startNode);

    logs.push({
      step: 1,
      title: `Titik Awal: P1 (${startNode.name})`,
      desc: `Menggunakan mode <strong>Otomatis (Greedy Algorithm)</strong>. Urutan input diabaikan; sistem selalu memilih tujuan terdekat dari posisi saat ini.`,
      isDecision: false
    });

    let current = startNode;
    let unvisited = points.slice(1);
    let stepCount = 2;

    while (unvisited.length > 0) {
      let nearest = null;
      let minDistance = Infinity;
      const evaluationList = [];

      // Hitung jarak dari posisi saat ini ke semua tujuan yang belum dikunjungi
      for (const candidate of unvisited) {
        const dist = GraphUtils.getDistanceBetween(current, candidate);
        const candNum = points.findIndex(p => p.id === candidate.id) + 1;
        evaluationList.push({
          num: candNum,
          name: candidate.name,
          dist: dist
        });

        if (dist < minDistance) {
          minDistance = dist;
          nearest = candidate;
        }
      }

      const evalText = evaluationList
        .map(e => `&bull; Ke P${e.num} (${e.name}): <strong>${e.dist.toFixed(2)} km</strong>`)
        .join('<br>');

      const chosenNum = points.findIndex(p => p.id === nearest.id) + 1;
      const currentNum = points.findIndex(p => p.id === current.id) + 1;

      logs.push({
        step: stepCount++,
        title: `Dari P${currentNum} (${current.name}):`,
        desc: `${evalText}<br><span style="color: #059669; font-weight: 700;"><i class="fa-solid fa-check"></i> Pilih Terdekat: P${chosenNum} (${nearest.name}) &bull; ${minDistance.toFixed(2)} km</span>`,
        isDecision: true
      });

      // Pindah ke tujuan terdekat, lalu tandai sudah dikunjungi
      current = nearest;
      path.push(current);
      unvisited = unvisited.filter(p => p.id !== nearest.id);
    }

    // Opsional: jika user mengaktifkan "Pulang ke Titik Awal"
    if (returnToStart && path.length > 1) {
      const returnDist = GraphUtils.getDistanceBetween(current, startNode);
      const lastNum = points.findIndex(p => p.id === current.id) + 1;
      logs.push({
        step: stepCount,
        title: `Kembali ke Titik Awal:`,
        desc: `Dari P${lastNum} (${current.name}) kembali ke P1 (${startNode.name}) &bull; Jarak ${returnDist.toFixed(2)} km.`,
        isDecision: false
      });
      path.push(startNode);
    }

    const { segments, totalDistanceKm } = this.buildSegmentDetails(points, path);
    return { path, segments, totalDistanceKm, logs };
  },

  /**
   * Menghitung daftar jarak tiap ruas dan total jarak keseluruhan
   */
  buildSegmentDetails(points, route) {
    const segments = [];
    let totalDistanceKm = 0;

    for (let i = 0; i < route.length - 1; i++) {
      const fromPoint = route[i];
      const toPoint = route[i + 1];
      const distanceKm = GraphUtils.getDistanceBetween(fromPoint, toPoint);
      const fromNum = points.findIndex(p => p.id === fromPoint.id) + 1;
      const toNum = points.findIndex(p => p.id === toPoint.id) + 1;

      totalDistanceKm += distanceKm;
      segments.push({
        ruasNum: i + 1,
        fromPoint,
        toPoint,
        fromNum,
        toNum,
        distanceKm
      });
    }

    return { segments, totalDistanceKm };
  },

  /**
   * Menjumlahkan seluruh bobot jarak (km) dari rute hasil perhitungan
   */
  calculateTotalDistance(route) {
    let total = 0;
    for (let i = 0; i < route.length - 1; i++) {
      total += GraphUtils.getDistanceBetween(route[i], route[i + 1]);
    }
    return total;
  }
};
