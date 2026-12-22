import { useEffect } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { useLanguage } from "../context/useLanguage";

export type Coordinates = {
  latitude: number;
  longitude: number;
};

const DEFAULT_MAP_CENTER: [number, number] = [20.5937, 78.9629];

interface LocationPickerProps {
  location: Coordinates | null;
  onChange: (location: Coordinates) => void;
}

export default function LocationPicker({ location, onChange }: LocationPickerProps) {
  const { t } = useLanguage();
  const center: [number, number] = location
    ? [location.latitude, location.longitude]
    : DEFAULT_MAP_CENTER;

  return (
    <div className="location-picker">
      <MapContainer center={center} zoom={location ? 13 : 4} scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClick onChange={onChange} />
        <MapViewport location={location} />
        {location && (
          <Marker position={[location.latitude, location.longitude]} title={t("selectedLocation")}>
            <Popup>{t("selectedLocation")}</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}

function MapClick({ onChange }: Pick<LocationPickerProps, "onChange">) {
  useMapEvents({
    click(event) {
      onChange({ latitude: event.latlng.lat, longitude: event.latlng.lng });
    },
  });
  return null;
}

function MapViewport({ location }: Pick<LocationPickerProps, "location">) {
  const map = useMap();
  useEffect(() => {
    if (location) {
      map.flyTo([location.latitude, location.longitude], Math.max(map.getZoom(), 13), { duration: 0.5 });
    }
  }, [location, map]);
  return null;
}
