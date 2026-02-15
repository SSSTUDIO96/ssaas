
// This is a new file: data/musicLibrary.ts
import { MusicLibrary } from '../types';

// Placeholder base64 encoded silent audio to avoid network requests and errors
// This is a very short, silent MP3 file.
const silentAudio = 'data:audio/mpeg;base64,SUQzBAAAAAABEVRYWFgAAAAtAAADY29tbWVudABCaWdTb3VuZEJhbmsuY29tIC8gTGFTb25vdGhlcXVlLm9yZwBURU5DAAAAHQAAA1N3aXRjaCBDb252ZXJ0ZXIgMy4wHgAAAAAAVFNTRQAAAAgAAANMYXZmNTcuODMuMTAwAAAAgAAAAAADhAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/4xjAAAAAAAAAANn/z/wAY4hAQRjAAAAAAAAAANn/z/wAY4hAQRjAAAAAAAAAANn/z/wAY4hAQRjAAAAAAAAAANn/z/wAY4hAQg7f//8AY4hAQR';

export const initialMusicLibrary: MusicLibrary = {
    'Cưới Studio': [
        { id: 'm1', name: 'Wedding Dream.mp3', url: silentAudio },
        { id: 'm2', name: 'Romantic Moments.mp3', url: silentAudio },
    ],
    'Baby': [
        { id: 'm3', name: 'Twinkle Little Star.mp3', url: silentAudio },
        { id: 'm4', name: 'Gentle Lullaby.mp3', url: silentAudio },
    ],
    'Gia đình': [
        { id: 'm5', name: 'Happy Home.mp3', url: silentAudio },
    ],
    'Concept': [
        { id: 'm6', name: 'Cinematic Inspiration.mp3', url: silentAudio },
    ],
    'Couple': [
        { id: 'm7', name: 'Our Story.mp3', url: silentAudio },
    ],
    'Sinh Nhật': [],
    'Bầu': [],
    'Kỷ yếu': [],
    'Khác': []
};
