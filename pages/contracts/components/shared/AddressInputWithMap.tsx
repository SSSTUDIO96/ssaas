
import React, { useState, useEffect, useRef } from 'react';
import { useSettings } from '../../../../contexts/AppContext';
import { LinkIcon, ExclamationTriangleIcon } from './Icons';

// Fix: Extend Window interface for google property
declare global {
    interface Window {
        google: any;
    }
}

interface AddressInputWithMapProps {
    value: string; // Address string
    onChange: (value: string) => void;

    mapLinkValue?: string;
    onMapLinkChange?: (link: string) => void;

    onDistanceCalculated?: (km: number) => void;

    // New prop for suggestions
    suggestions?: string[];

    placeholder?: string;
    className?: string;
    id?: string;
    "data-focus-id"?: string;
    disabled?: boolean;
}

// Mock Studio Coordinates (e.g., a central point in Thai Nguyen or Configured Studio Address)
// In a real app, this should come from useSettings() -> studioInfo
const STUDIO_LAT = 21.398;
const STUDIO_LNG = 105.865;

const AddressInputWithMap: React.FC<AddressInputWithMapProps> = ({
    value,
    onChange,
    mapLinkValue,
    onMapLinkChange,
    onDistanceCalculated,
    suggestions = [],
    placeholder,
    className,
    id,
    "data-focus-id": dataFocusId,
    disabled
}) => {
    const { googleMapsApiInfo } = useSettings();
    const apiKey = googleMapsApiInfo?.apiKey;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [searchInput, setSearchInput] = useState('');

    // Suggestion State
    const [showSuggestions, setShowSuggestions] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);

    // Map state
    const mapRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    // Google Maps Objects Refs (to keep them across renders without state lag)
    const mapInstanceRef = useRef<any>(null);
    const markerInstanceRef = useRef<any>(null);
    const directionsServiceRef = useRef<any>(null);
    const directionsRendererRef = useRef<any>(null);

    // Selected Location Data
    const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number; address: string } | null>(null);
    const [calculatedDistance, setCalculatedDistance] = useState<number | null>(null);
    const [travelTime, setTravelTime] = useState<string | null>(null);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [isCalculating, setIsCalculating] = useState(false);

    // API Key Check
    const hasApiKey = !!apiKey && apiKey.length > 10; // Basic validation

    // Filter suggestions based on input (Derived State)
    const filteredSuggestions = React.useMemo(() => {
        if (!value || !suggestions.length) return [];
        return suggestions.filter(
            item => item.toLowerCase().includes(value.toLowerCase()) && item !== value
        ).slice(0, 5);
    }, [value, suggestions]);

    // Handle click outside to close suggestions
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setShowSuggestions(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const handleSelectSuggestion = (suggestion: string) => {
        onChange(suggestion);
        setShowSuggestions(false);
    };

    // --- Load Google Maps Script ---
    useEffect(() => {
        if (!hasApiKey) return;

        const scriptId = 'google-maps-script';
        // If script already exists, don't reload, but maybe check if loaded
        if (document.getElementById(scriptId)) {
            return;
        }

        const script = document.createElement('script');
        script.id = scriptId;
        // Added 'places' for search and 'geometry' for calc
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places,geometry`;
        script.async = true;
        script.defer = true;
        script.onerror = () => {
            console.error("Google Maps Script Load Error. Check API Key.");
            setStatusMessage("Lỗi tải bản đồ. Vui lòng kiểm tra API Key.");
        };
        document.head.appendChild(script);
    }, [apiKey, hasApiKey]);


    // --- Initialize Map when Modal Opens ---
    useEffect(() => {
        if (isModalOpen && hasApiKey) {
            const initMap = () => {
                if (!mapRef.current || !window.google || !window.google.maps) {
                    setTimeout(initMap, 300); // Wait a bit longer for script
                    return;
                }

                // 1. Setup Map
                const studioLocation = { lat: STUDIO_LAT, lng: STUDIO_LNG };
                const map = new window.google.maps.Map(mapRef.current, {
                    center: studioLocation,
                    zoom: 14, // Default zoom
                    mapTypeControl: true, // Allow Satellite/Map switch
                    zoomControl: true,
                    streetViewControl: true,
                    fullscreenControl: true,
                    // 'greedy': all touch/scroll events are intercepted by map (easier interaction)
                    gestureHandling: 'greedy',
                    scrollwheel: true,
                    draggable: true,
                });
                mapInstanceRef.current = map;

                // 2. Setup Services
                const dirService = new window.google.maps.DirectionsService();
                const dirRenderer = new window.google.maps.DirectionsRenderer({
                    map: map,
                    draggable: false, // Route itself isn't draggable, markers are
                    suppressMarkers: true, // We use our own markers
                    preserveViewport: false,
                });

                directionsServiceRef.current = dirService;
                directionsRendererRef.current = dirRenderer;

                // 3. Setup Destination Marker (Draggable)
                const marker = new window.google.maps.Marker({
                    map: map,
                    draggable: true, // User can drag this!
                    animation: window.google.maps.Animation.DROP,
                    title: "Kéo thả để chỉnh vị trí",
                    position: studioLocation // Initial pos
                });
                markerInstanceRef.current = marker;

                // 4. Event: Marker Drag End -> Recalculate
                marker.addListener('dragend', (e: any) => {
                    const newPos = e.latLng;
                    calculateRoute(newPos, dirService, dirRenderer, marker);
                });

                // 5. Event: Map Click -> Move Marker & Recalculate
                map.addListener('click', (e: any) => {
                    if (e.latLng) {
                        marker.setPosition(e.latLng);
                        calculateRoute(e.latLng, dirService, dirRenderer, marker);
                    }
                });

                // 6. Setup Search Box
                if (searchInputRef.current) {
                    const searchBox = new window.google.maps.places.SearchBox(searchInputRef.current);

                    map.addListener("bounds_changed", () => {
                        searchBox.setBounds(map.getBounds());
                    });

                    searchBox.addListener('places_changed', () => {
                        const places = searchBox.getPlaces();
                        if (!places || places.length === 0) return;

                        const place = places[0];
                        if (!place.geometry || !place.geometry.location) return;

                        // Update Map View
                        if (place.geometry.viewport) {
                            map.fitBounds(place.geometry.viewport);
                        } else {
                            map.setCenter(place.geometry.location);
                            map.setZoom(16); // Zoom in on search result
                        }

                        // Move Marker & Calc
                        marker.setPosition(place.geometry.location);
                        calculateRoute(place.geometry.location, dirService, dirRenderer, marker, place.formatted_address);
                    });
                }
            };

            initMap();
        } else if (isModalOpen && !hasApiKey) {
            // Reset state for Guide View
            setSelectedLocation(null);
        }
    }, [isModalOpen, hasApiKey]); // Removed dependencies that shouldn't trigger re-init


    // --- Calculate Route Function ---
    const calculateRoute = (
        destination: any,
        service: any,
        renderer: any,
        marker: any,
        addressOverride?: string
    ) => {
        setIsCalculating(true);
        setStatusMessage("Đang tính toán đường đi & khoảng cách...");

        const request = {
            origin: { lat: STUDIO_LAT, lng: STUDIO_LNG },
            destination: destination,
            travelMode: window.google.maps.TravelMode.DRIVING,
        };

        service.route(request, (result: any, status: any) => {
            setIsCalculating(false);
            if (status === 'OK') {
                renderer.setDirections(result);
                const leg = result.routes[0].legs[0];

                // Update State
                const distKm = Math.round((leg.distance.value / 1000) * 10) / 10;
                setCalculatedDistance(distKm);
                setTravelTime(leg.duration.text);

                const finalAddress = addressOverride || leg.end_address;
                setSearchInput(finalAddress); // Update input box

                setSelectedLocation({
                    lat: leg.end_location.lat(),
                    lng: leg.end_location.lng(),
                    address: finalAddress
                });
                setStatusMessage(null);
            } else {
                console.error('Directions request failed due to ' + status);
                setStatusMessage("Không tìm thấy đường đi ô tô đến vị trí này. (Hãy thử di chuyển ghim ra đường lớn)");
                // Still update marker position visually even if route fails
                setSelectedLocation({
                    lat: destination.lat(),
                    lng: destination.lng(),
                    address: "Vị trí không có đường đi"
                });
            }
        });
    };

    const handleConfirm = () => {
        if (selectedLocation) {
            if (selectedLocation.address && selectedLocation.address !== value) {
                onChange(selectedLocation.address);
            }

            const link = `https://www.google.com/maps/dir/?api=1&origin=${STUDIO_LAT},${STUDIO_LNG}&destination=${selectedLocation.lat},${selectedLocation.lng}&travelmode=driving`;
            if (onMapLinkChange) {
                onMapLinkChange(link);
            }

            if (onDistanceCalculated && calculatedDistance !== null) {
                onDistanceCalculated(calculatedDistance);
            }
        }
        setIsModalOpen(false);
    };

    const renderApiKeyGuide = () => (
        <div className="p-6 space-y-6 bg-white dark:bg-gray-900">
            <div className="text-center border-b border-app pb-4">
                <div className="mx-auto w-12 h-12 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center mb-3">
                    <ExclamationTriangleIcon className="h-8 w-8" />
                </div>
                <h4 className="text-xl font-bold text-app-primary">Chưa cấu hình Google Maps API</h4>
                <p className="text-sm text-app-secondary mt-1">Để sử dụng tính năng bản đồ, tìm kiếm địa điểm và tính khoảng cách tự động.</p>
            </div>

            <div className="space-y-4 text-sm text-app-primary">
                <h5 className="font-bold text-base">Hướng dẫn thiết lập (Dành cho Quản lý/Admin):</h5>

                <div className="flex gap-4 items-start">
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold shrink-0">1</div>
                    <div>
                        <p className="font-semibold">Truy cập Google Cloud Console</p>
                        <p className="text-app-secondary text-xs mt-1">Đăng nhập tài khoản Google và tạo Project mới.</p>
                        <a href="https://console.cloud.google.com/google/maps-apis/home" target="_blank" rel="noreferrer" className="text-blue-600 hover:underline text-xs inline-flex items-center gap-1 mt-1">
                            Mở Google Cloud <LinkIcon className="h-3 w-3" />
                        </a>
                    </div>
                </div>

                <div className="flex gap-4 items-start">
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold shrink-0">2</div>
                    <div>
                        <p className="font-semibold">Bật các thư viện API cần thiết</p>
                        <p className="text-app-secondary text-xs mt-1">Vào mục <strong>"APIs & Services" &gt; "Enable APIs"</strong> và tìm bật:</p>
                        <ul className="list-disc list-inside text-xs mt-1 text-gray-600 bg-gray-100 p-2 rounded">
                            <li>Maps JavaScript API</li>
                            <li>Places API (New)</li>
                            <li>Directions API</li>
                            <li>Geocoding API</li>
                        </ul>
                    </div>
                </div>

                <div className="flex gap-4 items-start">
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold shrink-0">3</div>
                    <div>
                        <p className="font-semibold">Tạo API Key</p>
                        <p className="text-app-secondary text-xs mt-1">Vào <strong>"Credentials"</strong>, tạo API Key mới. Sao chép mã khóa (VD: AlzaSy...).</p>
                    </div>
                </div>

                <div className="flex gap-4 items-start">
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold shrink-0">4</div>
                    <div>
                        <p className="font-semibold">Nhập Key vào App</p>
                        <p className="text-app-secondary text-xs mt-1">Vào menu <strong>Cài đặt &gt; Cấu hình API</strong> và dán mã vào ô Google Maps API.</p>
                    </div>
                </div>
            </div>

            <div className="bg-blue-50 p-3 rounded-md border border-blue-100 text-xs text-blue-800">
                <strong>Lưu ý:</strong> Google Maps API là dịch vụ trả phí (có hạn mức miễn phí hàng tháng). Bạn cần liên kết thẻ thanh toán (Billing Account) trên Google Cloud để API hoạt động.
            </div>
        </div>
    );

    return (
        <div className="w-full" ref={wrapperRef}>
            <div className="flex gap-2 items-start">
                {/* Address Input Group */}
                <div className="relative flex-grow">
                    <input
                        id={id}
                        data-focus-id={dataFocusId}
                        type="text"
                        value={value || ''}
                        onChange={(e) => {
                            onChange(e.target.value);
                            setShowSuggestions(true);
                        }}
                        onFocus={() => setShowSuggestions(true)}
                        className={`${className} pr-8`}
                        placeholder={placeholder}
                        disabled={disabled}
                        autoComplete="off"
                    />

                    {/* Suggestions Dropdown */}
                    {showSuggestions && filteredSuggestions.length > 0 && !disabled && (
                        <ul className="absolute z-50 w-full bg-white dark:bg-gray-800 border border-app rounded-md shadow-lg mt-1 max-h-48 overflow-y-auto">
                            {filteredSuggestions.map((suggestion, index) => (
                                <li
                                    key={index}
                                    className="px-3 py-2 text-sm text-app-primary hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer transition-colors"
                                    onClick={() => handleSelectSuggestion(suggestion)}
                                >
                                    {suggestion}
                                </li>
                            ))}
                        </ul>
                    )}

                    <button
                        type="button"
                        onClick={() => {
                            setSearchInput(value);
                            setIsModalOpen(true);
                        }}
                        className={`absolute right-2 top-2 text-gray-400 hover:text-[var(--color-accent-600)] transition-colors ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
                        title="Mở bản đồ"
                        disabled={disabled}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                            <path fillRule="evenodd" d="M11.54 22.351l.07.04.028.016a.76.76 0 00.723 0l.028-.015.071-.041a16.975 16.975 0 001.144-.742 19.58 19.58 0 002.683-2.282c1.944-1.99 3.963-4.98 3.963-8.827a8.25 8.25 0 00-16.5 0c0 3.846 2.02 6.837 3.963 8.827a19.58 19.58 0 002.682 2.282 16.975 16.975 0 001.145.742zM12 13.5a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                        </svg>
                    </button>
                </div>

                {/* Map Link Input (Optional) */}
                {onMapLinkChange && (
                    <div className="w-1/3 min-w-[120px]">
                        <div className="relative">
                            <input
                                type="text"
                                value={mapLinkValue || ''}
                                onChange={(e) => onMapLinkChange(e.target.value)}
                                className={`${className} pl-7 text-xs`}
                                placeholder="Link bản đồ..."
                                disabled={disabled}
                            />
                            <div className="absolute left-2 top-2.5 text-blue-500">
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                    <path d="M12.232 4.232a2.5 2.5 0 013.536 3.536l-1.225 1.224a.75.75 0 001.061 1.06l1.224-1.224a4 4 0 00-5.656-5.656l-3 3a4 4 0 00.225 5.865.75.75 0 00.977-1.138 2.5 2.5 0 01-.142-3.667l3-3z" />
                                    <path d="M11.603 7.96a.75.75 0 00-.977 1.138 2.5 2.5 0 01.142 3.667l-3 3a2.5 2.5 0 01-3.536-3.536l1.225-1.224a.75.75 0 00-1.061-1.06l-1.224 1.224a4 4 0 105.656 5.656l3-3a4 4 0 00-.225-5.865z" />
                                </svg>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Map Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-70 z-[100] flex justify-center items-center p-4" onClick={() => setIsModalOpen(false)}>
                    <div className="bg-app-card rounded-lg shadow-xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
                        {/* Header */}
                        <div className="p-4 border-b border-app bg-gray-50 dark:bg-gray-900/50 flex justify-between items-center">
                            <div>
                                <h3 className="font-bold text-app-primary flex items-center gap-2 text-lg">
                                    {hasApiKey ? "Chọn địa điểm" : "Yêu cầu Cấu hình API"}
                                </h3>
                                {hasApiKey && <p className="text-xs text-app-secondary mt-0.5">Tìm kiếm hoặc Kéo ghim đỏ để chọn chính xác vị trí</p>}
                            </div>
                            <button onClick={() => setIsModalOpen(false)} className="text-app-secondary hover:text-app-primary text-2xl font-light">&times;</button>
                        </div>

                        {/* Content */}
                        {!hasApiKey ? (
                            // --- Guide View ---
                            <div className="flex-grow overflow-y-auto">
                                {renderApiKeyGuide()}
                            </div>
                        ) : (
                            // --- Map View ---
                            <div className="p-4 space-y-4 flex-grow overflow-y-auto flex flex-col">
                                {/* Search Bar */}
                                <div className="flex-shrink-0">
                                    <div className="flex gap-2">
                                        <input
                                            ref={searchInputRef}
                                            type="text"
                                            value={searchInput}
                                            onChange={e => setSearchInput(e.target.value)}
                                            className="flex-grow p-3 border rounded-md bg-app-bg border-app text-sm focus:ring-2 focus:ring-[var(--color-accent-500)] outline-none shadow-sm"
                                            placeholder="Nhập địa chỉ cụ thể (VD: Số 10, Đường ABC, ...)"
                                            autoFocus
                                        />
                                    </div>
                                    {statusMessage && <p className="text-xs text-blue-600 mt-2 font-medium flex items-center animate-pulse"><span className="mr-1">ℹ️</span> {statusMessage}</p>}
                                </div>

                                {/* Map Container */}
                                <div className="flex-grow w-full min-h-[400px] relative rounded-lg overflow-hidden border-2 border-gray-200 dark:border-gray-700 shadow-inner">
                                    <div ref={mapRef} className="w-full h-full" />

                                    {/* Overlay Loading */}
                                    {isCalculating && (
                                        <div className="absolute inset-0 bg-white/50 dark:bg-black/50 z-30 flex items-center justify-center backdrop-blur-sm">
                                            <div className="flex flex-col items-center bg-white p-4 rounded-lg shadow-lg">
                                                <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-2"></div>
                                                <span className="text-sm font-semibold text-blue-600">Đang tính toán...</span>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Result Info Card */}
                                {selectedLocation && (
                                    <div className="flex-shrink-0 bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-100 dark:border-blue-800 shadow-sm">
                                        <div className="grid grid-cols-2 gap-4 text-sm">
                                            <div className="col-span-2">
                                                <p className="text-xs text-app-secondary uppercase font-semibold">Điểm đến</p>
                                                <p className="text-app-primary font-medium truncate" title={selectedLocation.address}>{selectedLocation.address}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-app-secondary uppercase font-semibold">Khoảng cách (lái xe)</p>
                                                <p className="text-xl font-bold text-[var(--color-accent-600)]">{calculatedDistance} km</p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-app-secondary uppercase font-semibold">Thời gian dự kiến</p>
                                                <p className="text-xl font-bold text-app-primary">{travelTime || '--'}</p>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Footer Actions */}
                        <div className="p-4 border-t border-app bg-app-bg/50 flex justify-end gap-3">
                            <button onClick={() => setIsModalOpen(false)} className="px-6 py-2.5 rounded-lg text-sm font-medium bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 transition-colors">
                                {hasApiKey ? 'Hủy bỏ' : 'Đóng'}
                            </button>
                            {hasApiKey && (
                                <button
                                    onClick={handleConfirm}
                                    disabled={!selectedLocation || isCalculating}
                                    className="px-6 py-2.5 rounded-lg text-sm font-medium text-white bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] disabled:bg-gray-400 disabled:cursor-not-allowed shadow-md transition-all transform hover:scale-105 active:scale-95"
                                >
                                    Xác nhận & Áp dụng
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AddressInputWithMap;
