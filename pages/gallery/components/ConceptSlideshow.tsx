
import React, { useState, useEffect, useRef } from 'react';
import { GalleryAlbum } from '../../../types';

interface ConceptSlideshowProps {
    album: GalleryAlbum;
    musicUrl: string;
    onClose: () => void;
}

// Custom CSS for Ken Burns effect injected into component
const slideStyles = `
    @keyframes ken-burns {
        0% { transform: scale(1); }
        100% { transform: scale(1.15); }
    }
    .animate-ken-burns {
        animation: ken-burns 15s ease-out forwards;
    }
`;

const ConceptSlideshow: React.FC<ConceptSlideshowProps> = ({ album, musicUrl, onClose }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const audioRef = useRef<HTMLAudioElement>(null);
    const images = album.images;

    useEffect(() => {
        if (images.length <= 1) return;
        
        const interval = setInterval(() => {
            setCurrentIndex((prevIndex) => (prevIndex + 1) % images.length);
        }, 5000); // Change slide every 5 seconds

        return () => clearInterval(interval);
    }, [images.length]);
    
    useEffect(() => {
        if (audioRef.current) {
            audioRef.current.volume = 0.5;
            audioRef.current.play().catch(e => console.log("Audio autoplay prevented"));
        }
    }, [musicUrl]);

    // Handle keyboard navigation
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'ArrowRight') {
                setCurrentIndex((prev) => (prev + 1) % images.length);
            } else if (e.key === 'ArrowLeft') {
                setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
            } else if (e.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [images.length, onClose]);

    if (!images || images.length === 0) return null;

    return (
        <div className="fixed inset-0 bg-black z-[100] flex items-center justify-center overflow-hidden">
            <style>{slideStyles}</style>
            
            {/* Background Music */}
            {musicUrl && (
                <audio ref={audioRef} src={musicUrl} loop className="hidden" />
            )}
            
            {/* Controls */}
            <div className="absolute top-0 left-0 right-0 p-6 z-50 flex justify-between items-start bg-gradient-to-b from-black/60 to-transparent">
                <div className="text-white">
                    <h2 className="text-3xl font-bold drop-shadow-md tracking-wide font-serif">{album.name}</h2>
                    <p className="text-sm text-gray-200 drop-shadow-md opacity-90">{album.category} • {currentIndex + 1}/{images.length}</p>
                </div>
                <button 
                    onClick={onClose} 
                    className="text-white/80 hover:text-white transition-colors bg-black/20 hover:bg-black/40 p-2 rounded-full backdrop-blur-sm"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>
            
            {/* Music Control Indicator */}
            {musicUrl && (
                <div className="absolute bottom-6 left-6 z-50 flex items-center gap-3 group cursor-pointer" onClick={() => {
                    if (audioRef.current?.paused) audioRef.current.play(); else audioRef.current?.pause();
                }}>
                    <div className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 group-hover:bg-white/20 transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-white animate-pulse">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 9l10.5-3m0 6.553v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 11-.99-3.467l2.31-.66a2.25 2.25 0 001.632-2.163zm0 0V7.5A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.75" />
                        </svg>
                    </div>
                    <span className="text-white/80 text-xs font-medium drop-shadow-md group-hover:text-white">Đang phát nhạc nền</span>
                </div>
            )}

            {/* Slides */}
            <div className="w-full h-full relative bg-black">
                {images.map((img, index) => {
                    // Only render current and adjacent slides for performance, or simplest: render all but control opacity
                    // For smoothest cross-fade, we render all but rely on opacity.
                    // If many images, might need optimization. 
                    // For typical concept album (10-30 images), this is fine.
                    
                    const isActive = index === currentIndex;
                    
                    return (
                        <div 
                            key={index}
                            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${isActive ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}
                        >
                            {/* Inner container for Ken Burns effect */}
                            <div className={`w-full h-full ${isActive ? 'animate-ken-burns' : ''}`}>
                                <img
                                    src={img}
                                    alt={`Slide ${index}`}
                                    className="w-full h-full object-contain"
                                    loading={Math.abs(index - currentIndex) <= 1 ? "eager" : "lazy"}
                                />
                            </div>
                            
                            {/* Reflection/Blur Background for fill (optional luxury touch) */}
                            <div className="absolute inset-0 -z-10 overflow-hidden">
                                <img src={img} className="w-full h-full object-cover blur-3xl opacity-30 scale-110" alt="" />
                                <div className="absolute inset-0 bg-black/40"></div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Navigation Arrows */}
            <button 
                className="absolute left-4 top-1/2 -translate-y-1/2 z-50 p-4 text-white/50 hover:text-white transition-colors hover:bg-black/20 rounded-full"
                onClick={() => setCurrentIndex((prev) => (prev - 1 + images.length) % images.length)}
            >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                </svg>
            </button>
            <button 
                className="absolute right-4 top-1/2 -translate-y-1/2 z-50 p-4 text-white/50 hover:text-white transition-colors hover:bg-black/20 rounded-full"
                onClick={() => setCurrentIndex((prev) => (prev + 1) % images.length)}
            >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
            </button>
        </div>
    );
};

export default ConceptSlideshow;
