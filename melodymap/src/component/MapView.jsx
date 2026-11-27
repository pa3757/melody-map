import React from "react";

// 키가 필요 없는 OpenStreetMap 지도. 정확한 위치는 카카오맵·네이버 지도 검색으로 연결한다.
const MapView = ({ place }) => {
  const { lat, lng, approx, poi_name, poi_region } = place;
  const d = approx === "region" ? 0.12 : approx ? 0.035 : 0.02;
  const bbox = [lng - d, lat - d, lng + d, lat + d].join(",");
  const src =
    `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik` +
    (approx ? "" : `&marker=${lat},${lng}`);
  const q = encodeURIComponent(`${poi_region} ${poi_name}`);
  return (
    <div className="map-view">
      <iframe title={`${poi_name} 지도`} src={src} loading="lazy" />
      {approx && (
        <p className="map-note">
          ※ {approx === "region" ? `${poi_region} 지역 중심` : "대략적인 위치"}를 표시한 지도입니다. 정확한 위치는 아래
          링크에서 확인하세요.
        </p>
      )}
      <div className="map-links">
        <a href={`https://map.kakao.com/?q=${q}`} target="_blank" rel="noopener noreferrer">
          카카오맵에서 보기
        </a>
        <a href={`https://map.naver.com/p/search/${q}`} target="_blank" rel="noopener noreferrer">
          네이버 지도에서 보기
        </a>
      </div>
    </div>
  );
};

export default MapView;
