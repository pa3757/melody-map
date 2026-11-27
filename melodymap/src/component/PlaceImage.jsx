import React, { useState } from "react";

// 여행지 사진. 사진이 없거나 불러오지 못하면 지역 이름이 들어간 대체 카드를 보여 준다.
const PlaceImage = ({ place, className }) => {
  const [failed, setFailed] = useState(false);
  if (!place.img_rname || failed) {
    return (
      <div className={`${className} place-fallback`} role="img" aria-label={place.poi_name}>
        <span>{place.poi_region}</span>
        <strong>{place.poi_name}</strong>
      </div>
    );
  }
  return (
    <img
      src={place.img_rname}
      alt={place.poi_name}
      className={className}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
};

export default PlaceImage;
