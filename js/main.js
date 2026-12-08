/**
 * ============================================================================
 * MAIN.JS — Pengendali Utama Aplikasi (State & Event Listeners)
 * ============================================================================
 * File ini adalah "otak penghubung" yang menyatukan seluruh file lainnya:
 * - Mengelola daftar titik lokasi (this.points)
 * - Menghubungkan tombol-tombol UI dengan MapController, UIManager,
 *   GraphUtils (graph.js), dan RouteAlgorithms (algorithms.js)
 * ============================================================================
 */

class RouteApp {
  constructor() {
    this.points = [];
    this.calculatedRoute = null;
    this.totalDistanceKm = 0;
    this.activePickingPointId = null;

    this.ui = new UIManager();
    this.mapCtrl = new MapController('map', {
      onMapClick: (lat, lng) => this.handleMapClick(lat, lng),
      onMarkerDrag: (id, lat, lng) => this.handleLiveMarkerDrag(id, lat, lng),
      onMarkerDragEnd: (id, lat, lng) => this.updatePointCoords(id, lat, lng),
      onAnimStart: () => this.ui.setAnimPlayingUI(),
      onAnimPause: () => this.ui.setAnimPausedUI(),
      onAnimReset: (hasRoute) => this.ui.setAnimResetUI(hasRoute),
      onAnimProgress: (data) => this.ui.setAnimProgressUI(data),
      onAnimFinish: (data) => this.ui.setAnimFinishedUI(data)
    });

    this.init();
  }

  init() {
    this.mapCtrl.init();
    this.initEventListeners();
    this.refreshAll();
  }

  initEventListeners() {
    // Tambah titik baru
    document.getElementById('btn-add-point').addEventListener('click', () => {
      this.addNewPoint();
    });

    // Tampilkan rute
    document.getElementById('btn-calculate').addEventListener('click', () => {
      if (this.points.length < 2) {
        alert('Tambahkan 1 titik awal dan minimal 2 titik tujuan terlebih dahulu!');
        return;
      }
      this.computeRoute();
    });

    // Pilih cara menjalankan rute (Sesuai Urutan / Otomatis Greedy)
    document.querySelectorAll('input[name="algo_choice"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        document.querySelectorAll('.algo-card').forEach(c => c.classList.remove('active'));
        const activeCard = document.getElementById(`label-algo-${e.target.value}`);
        if (activeCard) activeCard.classList.add('active');
        this.computeRoute();
      });
    });

    // Opsi pulang ke Point 1
    document.getElementById('check-return-start').addEventListener('change', () => {
      this.computeRoute();
    });

    // Batal pilih lokasi via peta
    document.getElementById('btn-cancel-target').addEventListener('click', () => {
      this.cancelPickingMode();
    });

    // Kontrol animasi: Mulai, Jeda, Reset
    document.getElementById('btn-play').addEventListener('click', () => this.mapCtrl.startAnimation());
    document.getElementById('btn-pause').addEventListener('click', () => this.mapCtrl.pauseAnimation());
    document.getElementById('btn-reset').addEventListener('click', () => this.mapCtrl.resetAnimation());

    // Pengaturan kecepatan animasi
    document.querySelectorAll('.btn-speed').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.btn-speed').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        this.mapCtrl.setSpeedMultiplier(parseFloat(e.currentTarget.dataset.speed));
      });
    });

    // Tab Langkah Keputusan vs Adjacency Matrix
    document.querySelectorAll('.tab-item').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.tab-item').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-body').forEach(c => c.classList.add('hidden'));
        e.currentTarget.classList.add('active');
        document.getElementById(e.currentTarget.dataset.tab).classList.remove('hidden');
      });
    });

    // Hapus semua titik (kosongkan)
    document.getElementById('btn-reset-default').addEventListener('click', () => {
      this.clearAllPoints();
    });

    // Sembunyikan / tampilkan sidebar
    document.getElementById('btn-toggle-sidebar').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('collapsed');
      setTimeout(() => this.mapCtrl.invalidateSize(), 300);
    });
  }

  refreshAll() {
    this.renderPointsList();
    this.mapCtrl.syncMarkers(this.points);
    this.ui.renderMatrixTable(this.points);
    this.computeRoute();
  }

  renderPointsList() {
    this.ui.renderPointsUI(this.points, this.activePickingPointId, {
      onAddPoint: () => this.addNewPoint(),
      onRename: (id, name) => this.updatePointName(id, name),
      onTogglePick: (id) => this.activatePickingMode(id),
      onSearch: (id, query) => this.searchLocationForPoint(id, query),
      onDelete: (id) => this.deletePoint(id)
    });
  }

  // ==========================================================================
  // AKSI PENGGUNA PADA TITIK LOKASI
  // ==========================================================================
  addNewPoint() {
    const isFirst = this.points.length === 0;
    const center = this.mapCtrl.getCenter();
    const lastPoint = this.points[this.points.length - 1];

    const newLat = lastPoint ? lastPoint.lat - 0.006 : center.lat;
    const newLng = lastPoint ? lastPoint.lng + 0.006 : center.lng;

    this.points.push({
      id: `p_${Date.now()}`,
      name: isFirst ? 'Titik Awal' : `Tujuan ${this.points.length}`,
      lat: newLat,
      lng: newLng
    });

    this.refreshAll();
    this.ui.scrollPointsToBottom();
  }

  deletePoint(id) {
    this.points = this.points.filter(p => p.id !== id);
    if (this.activePickingPointId === id) {
      this.cancelPickingMode();
    }
    this.refreshAll();
  }

  clearAllPoints() {
    this.points = [];
    this.cancelPickingMode();
    this.refreshAll();
  }

  updatePointName(id, newName) {
    const point = this.points.find(p => p.id === id);
    if (!point) return;

    point.name = newName.trim() || 'Point';
    const pointNum = this.points.findIndex(p => p.id === id) + 1;

    this.mapCtrl.updateMarkerAppearance(point, pointNum);
    this.ui.renderMatrixTable(this.points);

    if (this.calculatedRoute) {
      this.ui.updateRouteSummary(this.points, this.calculatedRoute, this.totalDistanceKm);
    }
  }

  updatePointCoords(id, lat, lng) {
    const point = this.points.find(p => p.id === id);
    if (!point) return;

    point.lat = parseFloat(lat);
    point.lng = parseFloat(lng);

    const pointNum = this.points.findIndex(p => p.id === id) + 1;
    this.ui.updatePointCoordsDisplay(id, point.lat, point.lng);
    this.mapCtrl.updateMarkerPosition(point, pointNum);
    this.ui.renderMatrixTable(this.points);
    this.computeRoute();
  }

  handleLiveMarkerDrag(id, newLat, newLng) {
    const point = this.points.find(p => p.id === id);
    if (!point) return;

    point.lat = newLat;
    point.lng = newLng;

    this.ui.updatePointCoordsDisplay(id, newLat, newLng);
    this.mapCtrl.updateLivePolyline(this.calculatedRoute);
  }

  // ==========================================================================
  // MODE KLIK PETA & CARI ALAMAT
  // ==========================================================================
  activatePickingMode(pointId) {
    if (this.activePickingPointId === pointId) {
      this.cancelPickingMode();
      return;
    }

    this.activePickingPointId = pointId;
    const pointIndex = this.points.findIndex(p => p.id === pointId) + 1;
    const point = this.points.find(p => p.id === pointId);

    this.ui.showPickingBanner(pointIndex, point);
    this.mapCtrl.setCursor('crosshair');
    this.ui.renderPickingButtonsState(this.points, this.activePickingPointId);
  }

  cancelPickingMode() {
    this.activePickingPointId = null;
    this.ui.hidePickingBanner();
    this.mapCtrl.setCursor('');
    this.ui.renderPickingButtonsState(this.points, this.activePickingPointId);
  }

  handleMapClick(lat, lng) {
    if (!this.activePickingPointId) return;

    const pointId = this.activePickingPointId;
    this.updatePointCoords(pointId, lat, lng);
    this.cancelPickingMode();
  }

  async searchLocationForPoint(pointId, queryText) {
    if (!queryText || !queryText.trim()) return;

    try {
      const coords = await this.ui.searchLocationCoordinates(queryText);
      if (coords) {
        this.updatePointCoords(pointId, coords.lat, coords.lng);
        this.mapCtrl.focusLocation(coords.lat, coords.lng, 15);
      } else {
        alert(`Lokasi "${queryText}" tidak ditemukan. Silakan klik langsung pada peta atau masukkan nama tempat yang lebih spesifik.`);
      }
    } catch (err) {
      alert('Pencarian online tidak dapat dijangkau. Silakan klik langsung lokasi di peta.');
    }
  }

  // ==========================================================================
  // PERHITUNGAN RUTE MENGGUNAKAN ALGORITHMS.JS
  // ==========================================================================
  computeRoute() {
    if (this.points.length < 2) {
      this.calculatedRoute = null;
      this.totalDistanceKm = 0;
      this.mapCtrl.clearRoute();
      this.mapCtrl.resetAnimation();

      this.ui.clearAlgorithmLogs();
      this.ui.clearRouteMetrics();
      this.ui.clearRouteSummary();
      return;
    }

    this.mapCtrl.resetAnimation();

    const selectedAlgoEl = document.querySelector('input[name="algo_choice"]:checked');
    const algo = selectedAlgoEl ? selectedAlgoEl.value : 'sequential';
    const returnToStart = document.getElementById('check-return-start').checked;

    const result = algo === 'sequential'
      ? RouteAlgorithms.solveSequentialOrder(this.points, returnToStart)
      : RouteAlgorithms.solveGreedyNearestNeighbor(this.points, returnToStart);

    this.calculatedRoute = result.path;
    this.totalDistanceKm = result.totalDistanceKm;

    this.mapCtrl.renderRoutePolyline(this.calculatedRoute, this.totalDistanceKm, this.points);
    this.ui.renderAlgorithmLogs(result.logs, this.points, this.calculatedRoute, result.segments, this.totalDistanceKm);
    this.ui.updateRouteSummary(this.points, this.calculatedRoute, this.totalDistanceKm);
    this.ui.setRouteMetrics(this.points, this.calculatedRoute, this.totalDistanceKm);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.app = new RouteApp();
});
