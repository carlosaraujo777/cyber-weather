document.addEventListener('DOMContentLoaded', () => {
    const map = L.map('map', {
        zoomControl: false,
        attributionControl: false 
    }).setView([-15.78, -47.93], 3);

    // Camada Stadia Alidade Smooth Dark (Nomes em inglês, fundo escuro, sem chave)
 L.tileLayer('https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png?api_key=60552ce5-e8b3-4b67-ac21-3519917096e7', {
    maxZoom: 20
}).addTo(map);

    let currentMarker = null;

    document.addEventListener('atualizarMapa', function(event) {
        const lat = event.detail.lat;
        const lon = event.detail.lon;
        
       map.flyTo([lat, lon], 11, { duration: 2.5 }); // Aumentei o zoom para 11

        if (currentMarker) {
            map.removeLayer(currentMarker);
        }

        currentMarker = L.circleMarker([lat, lon], {
            radius: 6,
            color: '#00ffcc',
            fillColor: '#00ffcc',
            fillOpacity: 0.9,
            weight: 2
        }).addTo(map);
    });
});