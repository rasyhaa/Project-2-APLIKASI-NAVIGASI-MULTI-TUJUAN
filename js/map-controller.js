/**
 * ============================================================================
 * MAP-CONTROLLER.JS — Pengendali Peta Leaflet, Marker, Garis Rute, & Animasi
 * ============================================================================
 * File ini khusus mengatur semua hal yang muncul di atas peta:
 * 1. Menampilkan peta OpenStreetMap via Leaflet.
 * 2. Membuat, memperbarui, & menggeser pin marker titik (P1, P2, P3, ...).
 * 3. Menggambar garis rute (Polyline) antar titik.
 * 4. Menjalankan animasi lingkaran traveler yang bergerak mulus di sepanjang rute.
 * ============================================================================
 */

class MapController {
  constructor(mapElementId, callbacks = {}) {
    this.mapElementId = mapElementId;
    this.callbacks = callbacks;

    this.map = null;
    this.markersMap = {};
    this.routePolyline = null;
    this.routeLayerGroup = null;
    this.segmentLabelLayerGroup = null;

    // State animasi pergerakan traveler
    this.animationState = {
      isPlaying: false,
      isPaused: false,
      currentDistKm: 0,
      speedMultiplier: 1.0,
      baseSpeedKmPerSec: 2.2,
      animFrameId: null,
      lastTimestamp: null,
      travelerMarker: null
    };

    this.activeRoute = null;
    this.activePoints = [];
    this.totalDistanceKm = 0;
  }

  /**
   * Memulai peta Leaflet berpusat di koordinat default
   */
  init() {
    this.map = L.map(this.mapElementId, {
      center: [-7.288, 112.775],
      zoom: 13,
      zoomControl: false
    });

    L.control.zoom({ position: 'topright' }).addTo(this.map);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(this.map);

    this.routeLayerGroup = L.layerGroup().addTo(this.map);
    this.segmentLabelLayerGroup = L.layerGroup().addTo(this.map);

    this.map.on('click', (e) => {
      if (this.callbacks.onMapClick) {
        this.callbacks.onMapClick(e.latlng.lat, e.latlng.lng);
      }
    });
  }

  getCenter() {
    return this.map.getCenter();
  }

  focusLocation(lat, lng, zoom = 15) {
    this.map.setView([lat, lng], zoom);
  }

  invalidateSize() {
    this.map.invalidateSize();
  }

  setCursor(cursorStyle) {
    document.getElementById(this.mapElementId).style.cursor = cursorStyle;
  }

  // ==========================================================================
  // PENGELOLAAN MARKER TITIK DI PETA
  // ==========================================================================
  syncMarkers(points) {
    this.activePoints = points;
    const activeIds = points.map(p => p.id);

    // Hapus marker dari peta jika titiknya sudah dihapus
    Object.keys(this.markersMap).forEach(id => {
      if (!activeIds.includes(id)) {
        this.map.removeLayer(this.markersMap[id]);
        delete this.markersMap[id];
      }
    });

    // Tambah atau perbarui marker tiap titik
    points.forEach((point, index) => {
      const pointNum = index + 1;
      const isStart = index === 0;

      if (!this.markersMap[point.id]) {
        const customIcon = L.divIcon({
          html: this.createMarkerHtml(pointNum, point.name, isStart),
          className: 'custom-div-icon',
          iconSize: [120, 60],
          iconAnchor: [60, 20]
        });

        const marker = L.marker([point.lat, point.lng], {
          icon: customIcon,
          draggable: true
        }).addTo(this.map);

        marker.on('drag', (e) => {
          const pos = e.target.getLatLng();
          if (this.callbacks.onMarkerDrag) {
            this.callbacks.onMarkerDrag(point.id, pos.lat, pos.lng);
          }
        });

        marker.on('dragend', (e) => {
          const pos = e.target.getLatLng();
          if (this.callbacks.onMarkerDragEnd) {
            this.callbacks.onMarkerDragEnd(point.id, pos.lat, pos.lng);
          }
        });

        this.markersMap[point.id] = marker;
      } else {
        const marker = this.markersMap[point.id];
        marker.setLatLng([point.lat, point.lng]);
        marker.setIcon(L.divIcon({
          html: this.createMarkerHtml(pointNum, point.name, isStart),
          className: 'custom-div-icon',
          iconSize: [120, 60],
          iconAnchor: [60, 20]
        }));
      }

      this.updateMarkerPopup(point, pointNum);
    });
  }

  updateMarkerAppearance(point, pointNum) {
    const marker = this.markersMap[point.id];
    if (!marker) return;

    const isStart = pointNum === 1;
    marker.setIcon(L.divIcon({
      html: this.createMarkerHtml(pointNum, point.name, isStart),
      className: 'custom-div-icon',
      iconSize: [120, 60],
      iconAnchor: [60, 20]
    }));
    this.updateMarkerPopup(point, pointNum);
  }

  updateMarkerPosition(point, pointNum) {
    const marker = this.markersMap[point.id];
    if (!marker) return;

    marker.setLatLng([point.lat, point.lng]);
    this.updateMarkerPopup(point, pointNum);
  }

  createMarkerHtml(num, name, isStart) {
    return `
      <div class="modern-map-marker">
        <div class="marker-pin-circle ${isStart ? 'is-start' : ''}">P${num}</div>
        <div class="marker-tag-label">P${num}: ${name}</div>
      </div>
    `;
  }

  updateMarkerPopup(point, pointNum) {
    const marker = this.markersMap[point.id];
    if (!marker) return;

    const roleText = pointNum === 1 ? 'Titik Awal' : `Tujuan ${pointNum - 1}`;
    const content = `
      <div style="font-family: inherit; font-size: 13px; line-height: 1.4;">
        <strong style="color: #2563eb; font-size: 14px;">P${pointNum} (${roleText}): ${point.name}</strong><br>
        <span style="color: #64748b; font-size: 11px;">(Dapat digeser / drag di peta)</span><br>
        <span style="font-family: monospace; font-size: 11px; color: #475569;">
          Lat: ${point.lat.toFixed(5)}, Lng: ${point.lng.toFixed(5)}
        </span>
      </div>
    `;
    marker.bindPopup(content);
  }

  // ==========================================================================
  // MENGGAMBAR GARIS RUTE & JARAK TIAP RUAS DI PETA
  // ==========================================================================
  renderRoutePolyline(route, totalDistanceKm, points) {
    this.activeRoute = route;
    this.activePoints = points;
    this.totalDistanceKm = totalDistanceKm;

    this.routeLayerGroup.clearLayers();
    this.segmentLabelLayerGroup.clearLayers();
    if (!route || route.length < 2) {
      this.routePolyline = null;
      return;
    }

    const latLngs = route.map(p => [p.lat, p.lng]);

    this.routePolyline = L.polyline(latLngs, {
      color: '#2563eb',
      weight: 4,
      opacity: 0.85,
      dashArray: '6, 8',
      lineCap: 'round',
      lineJoin: 'round'
    });

    this.routeLayerGroup.addLayer(this.routePolyline);
    this.renderSegmentLabels(route);
    this.map.fitBounds(this.routePolyline.getBounds(), { padding: [60, 60] });
  }

  renderSegmentLabels(route) {
    this.segmentLabelLayerGroup.clearLayers();
    if (!route || route.length < 2) return;

    for (let i = 0; i < route.length - 1; i++) {
      const nodeA = route[i];
      const nodeB = route[i + 1];
      const distKm = GraphUtils.getDistanceBetween(nodeA, nodeB);
      const midLat = (nodeA.lat + nodeB.lat) / 2;
      const midLng = (nodeA.lng + nodeB.lng) / 2;

      const labelIcon = L.divIcon({
        html: `<div class="segment-dist-label">Ruas ${i + 1}: ${distKm.toFixed(2)} km</div>`,
        className: 'segment-label-wrapper',
        iconSize: [110, 22],
        iconAnchor: [55, 11]
      });

      L.marker([midLat, midLng], {
        icon: labelIcon,
        interactive: false,
        zIndexOffset: 500
      }).addTo(this.segmentLabelLayerGroup);
    }
  }

  updateLivePolyline(route) {
    if (route && this.routePolyline) {
      this.routePolyline.setLatLngs(route.map(p => [p.lat, p.lng]));
      this.renderSegmentLabels(route);
    }
  }

  clearRoute() {
    this.activeRoute = null;
    this.totalDistanceKm = 0;
    this.routePolyline = null;
    this.routeLayerGroup.clearLayers();
    this.segmentLabelLayerGroup.clearLayers();
  }

  // ==========================================================================
  // ANIMASI PERGERAKAN MARKER LINGKARAN (TRAVELER)
  // ==========================================================================
  setSpeedMultiplier(speed) {
    this.animationState.speedMultiplier = speed;
  }

  createTravelerMarker(lat, lng) {
    const travelerHtml = `
      <div style="position: relative; width: 34px; height: 34px;">
        <div class="traveler-halo"></div>
        <div class="traveler-puck" title="Posisi Anda">
          <i class="fa-solid fa-person-walking"></i>
        </div>
      </div>
    `;

    const icon = L.divIcon({
      html: travelerHtml,
      className: 'traveler-marker-container',
      iconSize: [34, 34],
      iconAnchor: [17, 17]
    });

    return L.marker([lat, lng], { icon: icon, zIndexOffset: 2000 });
  }

  startAnimation() {
    if (!this.activeRoute || this.activeRoute.length < 2) return;

    this.animationState.isPlaying = true;
    this.animationState.isPaused = false;
    this.animationState.lastTimestamp = performance.now();

    if (!this.animationState.travelerMarker) {
      const startNode = this.activeRoute[0];
      this.animationState.travelerMarker = this.createTravelerMarker(startNode.lat, startNode.lng);
      this.animationState.travelerMarker.addTo(this.map);
    }

    if (this.callbacks.onAnimStart) {
      this.callbacks.onAnimStart();
    }

    this.animationStep(performance.now());
  }

  pauseAnimation() {
    this.animationState.isPlaying = false;
    this.animationState.isPaused = true;

    if (this.animationState.animFrameId) {
      cancelAnimationFrame(this.animationState.animFrameId);
      this.animationState.animFrameId = null;
    }

    if (this.callbacks.onAnimPause) {
      this.callbacks.onAnimPause();
    }
  }

  resetAnimation() {
    this.animationState.isPlaying = false;
    this.animationState.isPaused = false;
    this.animationState.currentDistKm = 0;

    if (this.animationState.animFrameId) {
      cancelAnimationFrame(this.animationState.animFrameId);
      this.animationState.animFrameId = null;
    }

    if (this.animationState.travelerMarker) {
      this.map.removeLayer(this.animationState.travelerMarker);
      this.animationState.travelerMarker = null;
    }

    if (this.callbacks.onAnimReset) {
      this.callbacks.onAnimReset(Boolean(this.activeRoute));
    }
  }

  getInterpolatedPosition(distanceKm) {
    if (!this.activeRoute || this.activeRoute.length < 2) return null;

    let accumulated = 0;
    const totalSegments = this.activeRoute.length - 1;

    for (let i = 0; i < totalSegments; i++) {
      const nodeA = this.activeRoute[i];
      const nodeB = this.activeRoute[i + 1];
      const segDist = GraphUtils.getDistanceBetween(nodeA, nodeB);

      if (accumulated + segDist >= distanceKm || i === totalSegments - 1) {
        const segRemain = distanceKm - accumulated;
        const t = Math.max(0, Math.min(1, segDist > 0 ? segRemain / segDist : 1));

        return {
          lat: nodeA.lat + (nodeB.lat - nodeA.lat) * t,
          lng: nodeA.lng + (nodeB.lng - nodeA.lng) * t,
          nodeA,
          nodeB
        };
      }

      accumulated += segDist;
    }

    const last = this.activeRoute[this.activeRoute.length - 1];
    return {
      lat: last.lat,
      lng: last.lng,
      nodeA: this.activeRoute[totalSegments - 1],
      nodeB: last
    };
  }

  animationStep(timestamp) {
    if (!this.animationState.isPlaying) return;

    const rawDt = timestamp - this.animationState.lastTimestamp;
    const dt = Math.min(Math.max(rawDt, 1), 50);
    this.animationState.lastTimestamp = timestamp;

    const speedKmPerSec = this.animationState.baseSpeedKmPerSec * this.animationState.speedMultiplier;
    const deltaKm = (speedKmPerSec * dt) / 1000;

    this.animationState.currentDistKm += deltaKm;

    if (this.animationState.currentDistKm >= this.totalDistanceKm) {
      this.animationState.currentDistKm = this.totalDistanceKm;
      this.finishAnimation();
      return;
    }

    const pos = this.getInterpolatedPosition(this.animationState.currentDistKm);
    if (pos && this.animationState.travelerMarker) {
      this.animationState.travelerMarker.setLatLng([pos.lat, pos.lng]);

      const idxA = this.activePoints.findIndex(p => p.id === pos.nodeA.id) + 1;
      const idxB = this.activePoints.findIndex(p => p.id === pos.nodeB.id) + 1;
      const progressPct = (this.animationState.currentDistKm / this.totalDistanceKm) * 100;

      if (this.callbacks.onAnimProgress) {
        this.callbacks.onAnimProgress({
          coveredKm: this.animationState.currentDistKm,
          progressPct,
          idxA,
          idxB,
          targetName: pos.nodeB.name
        });
      }
    }

    this.animationState.animFrameId = requestAnimationFrame((ts) => this.animationStep(ts));
  }

  finishAnimation() {
    this.animationState.isPlaying = false;

    const finalNode = this.activeRoute[this.activeRoute.length - 1];
    const finalIdx = this.activePoints.findIndex(p => p.id === finalNode.id) + 1;

    if (this.animationState.travelerMarker) {
      this.animationState.travelerMarker.setLatLng([finalNode.lat, finalNode.lng]);
    }

    if (this.callbacks.onAnimFinish) {
      this.callbacks.onAnimFinish({
        totalDistKm: this.totalDistanceKm,
        finalIdx,
        finalName: finalNode.name
      });
    }
  }
}
