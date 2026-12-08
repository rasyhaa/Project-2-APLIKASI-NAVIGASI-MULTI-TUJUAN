/**
 * ============================================================================
 * UI.JS — Pengatur Tampilan Panel Sidebar, Tabel Matriks, Log, & Cari Alamat
 * ============================================================================
 * File ini khusus bertugas memperbarui elemen HTML di layar:
 * 1. Menampilkan daftar kartu titik (atau pesan kosong saat awal dibuka).
 * 2. Menampilkan Adjacency Matrix dalam bentuk tabel HTML.
 * 3. Menampilkan Log Langkah Keputusan algoritma.
 * 4. Mengupdate angka metrik animasi & status perjalanan.
 * 5. Mencari koordinat tempat dari nama alamat menggunakan OpenStreetMap.
 * ============================================================================
 */

class UIManager {
  /**
   * Merender daftar kartu titik di panel kiri
   */
  renderPointsUI(points, activePickingPointId, handlers) {
    const container = document.getElementById('points-container');
    container.innerHTML = '';

    if (points.length === 0) {
      container.innerHTML = `
        <div class="empty-points-box">
          <i class="fa-solid fa-map-location-dot"></i>
          <div>
            Belum ada titik lokasi.<br>
            Tambahkan <strong>1 Titik Awal</strong> dan <strong>beberapa Titik Tujuan</strong> di peta.
          </div>
          <button class="btn btn-primary btn-sm" id="btn-empty-add-point">
            <i class="fa-solid fa-plus"></i> Tambah Titik Awal
          </button>
        </div>
      `;
      const emptyAddBtn = document.getElementById('btn-empty-add-point');
      if (emptyAddBtn && handlers.onAddPoint) {
        emptyAddBtn.addEventListener('click', handlers.onAddPoint);
      }
      return;
    }

    points.forEach((point, index) => {
      const pointNum = index + 1;
      const isStart = index === 0;
      const isPicking = activePickingPointId === point.id;
      const placeholderText = isStart ? 'Nama Titik Awal...' : `Nama Tujuan ${index}...`;

      const card = document.createElement('div');
      card.className = `point-card ${isPicking ? 'active-target' : ''}`;
      card.id = `card-${point.id}`;

      card.innerHTML = `
        <div class="point-card-top">
          <span class="point-num-badge ${isStart ? 'start' : ''}" title="${isStart ? 'Titik Awal' : `Tujuan ${index}`}">P${pointNum}</span>
          <div class="point-input-wrapper">
            <input 
              type="text" 
              class="point-name-edit" 
              id="name-input-${point.id}" 
              value="${point.name}" 
              title="Ketik untuk mengubah nama titik" 
              placeholder="${placeholderText}"
            />
          </div>
          <button class="btn-remove-point" data-delete-id="${point.id}" title="Hapus titik ini">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div class="point-actions-row">
          <button class="btn-map-pick ${isPicking ? 'active' : ''}" id="btn-pick-${point.id}">
            <i class="fa-solid fa-crosshairs"></i> ${isPicking ? 'Klik di Peta...' : 'Set via Peta'}
          </button>
          <button class="btn-search-toggle" id="btn-toggle-search-${point.id}" title="Cari alamat / tempat">
            <i class="fa-solid fa-magnifying-glass"></i>
          </button>
        </div>

        <div class="point-search-panel hidden" id="search-panel-${point.id}">
          <input type="text" class="point-search-field" id="search-input-${point.id}" placeholder="Ketik tempat/jalan..." />
          <button class="btn-search-submit" id="btn-search-${point.id}">Cari</button>
        </div>

        <div class="point-coords-meta" id="coords-${point.id}">
          <span>Lat: ${point.lat.toFixed(5)}</span>
          <span>Lng: ${point.lng.toFixed(5)}</span>
        </div>
      `;

      // Ubah nama titik secara real-time
      const nameInput = card.querySelector(`#name-input-${point.id}`);
      nameInput.addEventListener('input', (e) => handlers.onRename(point.id, e.target.value));
      nameInput.addEventListener('change', (e) => handlers.onRename(point.id, e.target.value));

      // Aktifkan mode pilih di peta
      const btnPick = card.querySelector(`#btn-pick-${point.id}`);
      btnPick.addEventListener('click', () => handlers.onTogglePick(point.id));

      // Panel cari alamat
      const btnToggleSearch = card.querySelector(`#btn-toggle-search-${point.id}`);
      const searchPanel = card.querySelector(`#search-panel-${point.id}`);
      const searchInput = card.querySelector(`#search-input-${point.id}`);
      const btnSearch = card.querySelector(`#btn-search-${point.id}`);

      btnToggleSearch.addEventListener('click', () => {
        searchPanel.classList.toggle('hidden');
        if (!searchPanel.classList.contains('hidden')) {
          searchInput.focus();
        }
      });

      const executeSearch = () => handlers.onSearch(point.id, searchInput.value);
      btnSearch.addEventListener('click', executeSearch);
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') executeSearch();
      });

      // Hapus titik
      const btnDel = card.querySelector(`[data-delete-id="${point.id}"]`);
      if (btnDel) {
        btnDel.addEventListener('click', () => handlers.onDelete(point.id));
      }

      container.appendChild(card);
    });
  }

  scrollPointsToBottom() {
    const container = document.getElementById('points-container');
    if (container) container.scrollTop = container.scrollHeight;
  }

  updatePointCoordsDisplay(pointId, lat, lng) {
    const coordsTag = document.getElementById(`coords-${pointId}`);
    if (coordsTag) {
      coordsTag.innerHTML = `<span>Lat: ${lat.toFixed(5)}</span><span>Lng: ${lng.toFixed(5)}</span>`;
    }
  }

  showPickingBanner(pointIndex, point) {
    const banner = document.getElementById('map-target-banner');
    document.getElementById('target-point-name').innerText = `Point ${pointIndex} (${point.name})`;
    banner.classList.remove('hidden');

    document.querySelectorAll('.point-card').forEach(c => c.classList.remove('active-target'));
    const activeCard = document.getElementById(`card-${point.id}`);
    if (activeCard) activeCard.classList.add('active-target');
  }

  hidePickingBanner() {
    document.getElementById('map-target-banner').classList.add('hidden');
    document.querySelectorAll('.point-card').forEach(c => c.classList.remove('active-target'));
  }

  renderPickingButtonsState(points, activePickingPointId) {
    points.forEach(point => {
      const btnPick = document.getElementById(`btn-pick-${point.id}`);
      if (btnPick) {
        if (activePickingPointId === point.id) {
          btnPick.classList.add('active');
          btnPick.innerHTML = '<i class="fa-solid fa-crosshairs fa-spin"></i> Klik di Peta...';
        } else {
          btnPick.classList.remove('active');
          btnPick.innerHTML = '<i class="fa-solid fa-crosshairs"></i> Set via Peta';
        }
      }
    });
  }

  /**
   * Merender tabel Adjacency Matrix dari array 2D hasil GraphUtils
   */
  renderMatrixTable(points) {
    const container = document.getElementById('matrix-container');
    const n = points.length;

    if (n < 2) {
      container.innerHTML = '<p class="empty-state">Tambahkan minimal 2 titik lokasi untuk melihat matriks jarak.</p>';
      return;
    }

    const matrix = GraphUtils.buildAdjacencyMatrix(points);
    let html = '<table class="matrix-table"><thead><tr><th>Node</th>';

    points.forEach((p, idx) => {
      html += `<th title="${p.name}">P${idx + 1}</th>`;
    });
    html += '</tr></thead><tbody>';

    for (let i = 0; i < n; i++) {
      html += `<tr><th>P${i + 1}</th>`;
      for (let j = 0; j < n; j++) {
        if (i === j) {
          html += '<td class="dim">0.00</td>';
        } else {
          html += `<td>${matrix[i][j].toFixed(2)}</td>`;
        }
      }
      html += '</tr>';
    }

    html += '</tbody></table>';
    container.innerHTML = html;
  }

  /**
   * Merender urutan kunjungan, jarak tiap ruas, jarak total, & langkah keputusan
   */
  renderAlgorithmLogs(logs, points = [], route = [], segments = [], totalDistanceKm = 0) {
    const container = document.getElementById('algorithm-logs');
    container.innerHTML = '';

    // 1. Ringkasan Urutan Kunjungan & Jarak Tiap Ruas (Wajib untuk kedua mode)
    if (route && route.length >= 2) {
      const orderText = route.map((p, i) => {
        const idx = points.findIndex(pt => pt.id === p.id) + 1;
        return `${i + 1}. <strong>P${idx} (${p.name})</strong>`;
      }).join(' &rarr; ');

      const ruasLines = segments.map(seg =>
        `&bull; Ruas ${seg.ruasNum}: P${seg.fromNum} (${seg.fromPoint.name}) &rarr; P${seg.toNum} (${seg.toPoint.name}) = <strong>${seg.distanceKm.toFixed(2)} km</strong>`
      ).join('<br>');

      const summaryBubble = document.createElement('div');
      summaryBubble.className = 'log-bubble decision';
      summaryBubble.innerHTML = `
        <div class="log-step-tag">Urutan Kunjungan &amp; Jarak Ruas</div>
        <div style="margin-bottom: 6px;">${orderText}</div>
        <div>${ruasLines}</div>
        <div style="margin-top: 6px; padding-top: 5px; border-top: 1px solid #bbf7d0; color: #059669; font-weight: 700;">
          Jarak Total: ${totalDistanceKm.toFixed(2)} km
        </div>
      `;
      container.appendChild(summaryBubble);
    }

    // 2. Detail Langkah Evaluasi
    logs.forEach(log => {
      const bubble = document.createElement('div');
      bubble.className = `log-bubble ${log.isDecision ? 'decision' : ''}`;
      bubble.innerHTML = `
        <div class="log-step-tag">Langkah ${log.step}: ${log.title}</div>
        <div>${log.desc}</div>
      `;
      container.appendChild(bubble);
    });
  }

  clearAlgorithmLogs() {
    document.getElementById('algorithm-logs').innerHTML =
      '<p class="empty-state">Tambahkan 1 titik awal dan tujuan untuk melihat urutan &amp; jarak tiap ruas.</p>';
  }

  updateRouteSummary(points, route, totalDistanceKm) {
    if (!route) return;
    const pathLabels = route.map(p => {
      const idx = points.findIndex(pt => pt.id === p.id) + 1;
      return `P${idx} (${p.name})`;
    }).join(' &rarr; ');

    document.getElementById('quick-route-summary').innerHTML = `
      <i class="fa-solid fa-route" style="color: #2563eb;"></i>
      <span><strong>Rute:</strong> ${pathLabels} &bull; <strong>${totalDistanceKm.toFixed(2)} km</strong></span>
    `;
  }

  clearRouteSummary() {
    document.getElementById('quick-route-summary').innerHTML = `
      <i class="fa-solid fa-route" style="color: #2563eb;"></i>
      <span>Tambahkan minimal 2 titik untuk menghitung rute</span>
    `;
  }

  setRouteMetrics(points, route, totalDistanceKm) {
    document.getElementById('metric-total-dist').innerText = `${totalDistanceKm.toFixed(2)} km`;
    document.getElementById('metric-covered-dist').innerText = '0.00 km';

    if (route && route.length >= 2) {
      const p1Index = points.findIndex(p => p.id === route[0].id) + 1;
      const p2Index = points.findIndex(p => p.id === route[1].id) + 1;
      document.getElementById('metric-current-segment').innerText = `P${p1Index} \u2192 P${p2Index}`;
    }

    document.getElementById('btn-play').disabled = false;
    document.getElementById('anim-status-text').innerText = 'Rute siap dijalankan';
  }

  clearRouteMetrics() {
    document.getElementById('metric-total-dist').innerText = '-';
    document.getElementById('metric-covered-dist').innerText = '0.00 km';
    document.getElementById('metric-current-segment').innerText = '-';
  }

  setAnimPlayingUI() {
    document.getElementById('btn-play').disabled = true;
    document.getElementById('btn-pause').disabled = false;
    document.getElementById('anim-status-text').innerHTML =
      `<span style="color: #d97706; font-weight: 700;"><i class="fa-solid fa-person-walking fa-bounce"></i> Sedang berjalan...</span>`;
  }

  setAnimPausedUI() {
    document.getElementById('btn-play').disabled = false;
    document.getElementById('btn-pause').disabled = true;
    document.getElementById('anim-status-text').innerText = 'Animasi dijeda';
  }

  setAnimResetUI(hasRoute) {
    document.getElementById('anim-progress-bar').style.width = '0%';
    document.getElementById('metric-covered-dist').innerText = '0.00 km';
    document.getElementById('anim-status-text').innerText = hasRoute ? 'Rute siap dijalankan' : 'Belum ada rute';
    document.getElementById('btn-play').disabled = !hasRoute;
    document.getElementById('btn-pause').disabled = true;
  }

  setAnimProgressUI({ coveredKm, progressPct, idxA, idxB, targetName }) {
    document.getElementById('anim-progress-bar').style.width = `${Math.min(100, progressPct).toFixed(1)}%`;
    document.getElementById('metric-covered-dist').innerText = `${coveredKm.toFixed(2)} km`;
    document.getElementById('metric-current-segment').innerText = `P${idxA} \u2192 P${idxB}`;
    document.getElementById('anim-status-text').innerHTML = `
      <span style="color: #d97706; font-weight: 700;"><i class="fa-solid fa-person-walking"></i> Menuju <strong>Point ${idxB} (${targetName})</strong></span>
    `;
  }

  setAnimFinishedUI({ totalDistKm, finalIdx, finalName }) {
    document.getElementById('anim-progress-bar').style.width = '100%';
    document.getElementById('metric-covered-dist').innerText = `${totalDistKm.toFixed(2)} km`;
    document.getElementById('anim-status-text').innerHTML = `
      <span style="color: #059669; font-weight: 700;"><i class="fa-solid fa-circle-check"></i> Selesai di Point ${finalIdx} (${finalName})!</span>
    `;
    document.getElementById('btn-play').disabled = false;
    document.getElementById('btn-pause').disabled = true;
  }

  /**
   * Mencari koordinat lokasi berdasarkan input teks (koordinat manual atau nama tempat via Nominatim)
   */
  async searchLocationCoordinates(queryText) {
    const trimmed = (queryText || '').trim();
    if (!trimmed) return null;

    // 1. Cek jika user mengetik koordinat manual, misal: -7.28, 112.79
    const coordMatch = trimmed.match(/^([-+]?[0-9]*\.?[0-9]+)[\s,]+([-+]?[0-9]*\.?[0-9]+)$/);
    if (coordMatch) {
      return {
        lat: parseFloat(coordMatch[1]),
        lng: parseFloat(coordMatch[2])
      };
    }

    // 2. Cari lewat API pencarian gratis OpenStreetMap (Nominatim) di Indonesia
    const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=id&q=${encodeURIComponent(trimmed)}&limit=1`;
    const response = await fetch(url);
    const data = await response.json();

    if (data && data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon)
      };
    }

    return null;
  }
}
