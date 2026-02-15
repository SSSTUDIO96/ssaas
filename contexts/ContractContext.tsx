
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useSettingsContext } from './SettingsContext';
import { Contract, CustomerProfile, ComboPackage, GalleryAlbum, CatalogItem, ConceptShoot, MusicLibrary, AdHocEvent, CostumeReturnPayload, Staff } from '../types';
import { deleteStorageUrls } from '../services/uploadService';
import { initialMusicLibrary } from '../data/musicLibrary';
import { initialCatalogs } from '../data/galleryData';
import { contractsApi, customersApi, scheduleApi, galleryApi, publicApi } from '../services/api';

interface ContractContextType {
    contracts: Contract[];
    setContracts: React.Dispatch<React.SetStateAction<Contract[]>>;
    updateContract: (contract: Contract) => void;
    saveContract: (contract: Contract) => void;
    deleteContract: (id: string) => void;
    restoreContract: (id: string, user: any) => void;
    migrateContractPackage: (contractId: string, contract: Contract) => string | null;

    customers: CustomerProfile[];
    updateCustomer: (customer: CustomerProfile) => void;
    leads: CustomerProfile[];
    addLead: (lead: any) => void;

    comboPackages: ComboPackage[];
    setComboPackages: React.Dispatch<React.SetStateAction<ComboPackage[]>>;

    galleryAlbums: GalleryAlbum[];
    addGalleryAlbum: (album: Omit<GalleryAlbum, 'id'>) => Promise<boolean>;
    updateGalleryAlbum: (album: GalleryAlbum) => void;
    deleteGalleryAlbum: (id: string) => Promise<void>;

    catalogs: CatalogItem[];
    addCatalog: (item: Omit<CatalogItem, 'id' | 'uploadDate'>) => void;
    deleteCatalog: (id: string) => void;

    conceptShoots: ConceptShoot[];
    addConceptShoot: (shoot: ConceptShoot) => void;
    updateConceptShoot: (shoot: ConceptShoot) => void;

    musicLibrary: MusicLibrary;
    setMusicLibrary: (lib: MusicLibrary) => void;

    adHocEvents: AdHocEvent[];
    addAdHocEvent: (event: AdHocEvent) => void;

    isLoading: boolean;
    hasInitialized: boolean;
}

const ContractContext = createContext<ContractContextType | undefined>(undefined);

export const ContractProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { comboPackages, setComboPackages } = useSettingsContext();
    const [isLoading, setIsLoading] = useState(true);
    const [hasInitialized, setHasInitialized] = useState(false);

    const [contracts, setContracts] = useState<Contract[]>([]);
    const [customers, setCustomers] = useState<CustomerProfile[]>([]);
    const [leads, setLeads] = useState<CustomerProfile[]>([]);
    const [galleryAlbums, setGalleryAlbums] = useState<GalleryAlbum[]>([]);
    const [catalogs, setCatalogs] = useState<CatalogItem[]>(initialCatalogs);
    const [conceptShoots, setConceptShoots] = useState<ConceptShoot[]>([]);
    const [musicLibrary, setMusicLibrary] = useState<MusicLibrary>(initialMusicLibrary);
    const [adHocEvents, setAdHocEvents] = useState<AdHocEvent[]>([]);

    // Load all data from API on mount (always — customer-facing pages need this data)
    useEffect(() => {
        loadDataFromAPI();
    }, []);

    const loadDataFromAPI = async () => {
        setIsLoading(true);
        try {
            const token = localStorage.getItem('auth_token');
            if (token) {
                // Authenticated: load everything
                const [apiContracts, apiCustomers, apiConceptShoots, apiAlbums, apiEvents] = await Promise.all([
                    contractsApi.getAll().catch(() => []),
                    customersApi.getAll().catch(() => []),
                    scheduleApi.getConceptShoots().catch(() => []),
                    galleryApi.getAlbums().catch(() => []),
                    scheduleApi.getEvents().catch(() => []),
                ]);
                setContracts(apiContracts);
                setCustomers(apiCustomers);
                setLeads(apiCustomers.filter((c: any) => c.status === 'Lead' || c.leadStatus));
                setConceptShoots(apiConceptShoots);
                setGalleryAlbums(apiAlbums);
                setAdHocEvents(apiEvents);
            } else {
                // Guest: load only public data (gallery albums & concepts)
                const [albumsResult, conceptsResult] = await Promise.all([
                    publicApi.getGalleryAlbums().catch(() => ({ data: [] })),
                    publicApi.getConcepts().catch(() => ({ data: [] })),
                ]);
                // Hydrate Prisma records: { id, data: {...} } → { id, ...data }
                const hydrateList = (list: any[]) => list.map((item: any) => {
                    if (item?.data && typeof item.data === 'object' && !Array.isArray(item.data)) {
                        const { data, tenantId, ...rest } = item;
                        return { ...data, ...rest };
                    }
                    return item;
                });
                setGalleryAlbums(hydrateList(albumsResult.data || []));
                setConceptShoots(hydrateList(conceptsResult.data || []));
            }
        } catch (error) {
            console.error('[ContractContext] Failed to load data from API:', error);
        } finally {
            setIsLoading(false);
            setHasInitialized(true);
        }
    };

    // Contract CRUD — API only
    const updateContract = async (contract: Contract) => {
        try {
            const updated = await contractsApi.update(contract.id, contract);
            setContracts(prev => prev.map(c => c.id === contract.id ? updated : c));
        } catch (error) {
            console.error('[ContractContext] Failed to update contract:', error);
        }
    };

    const saveContract = async (contract: Contract) => {
        try {
            const newContract = await contractsApi.create(contract);
            setContracts(prev => [...prev, newContract]);
        } catch (error) {
            console.error('[ContractContext] Failed to save contract:', error);
        }
    };

    const deleteContract = async (id: string) => {
        try {
            await contractsApi.delete(id);
            setContracts(prev => prev.filter(c => c.id !== id));
        } catch (error) {
            console.error('[ContractContext] Failed to delete contract:', error);
        }
    };

    const restoreContract = async (id: string, user: any) => {
        const restoredContract = contracts.find(c => c.id === id);
        if (!restoredContract) return;

        const updated = {
            ...restoredContract,
            status: 'Đang thực hiện' as any,
            editHistory: [
                ...restoredContract.editHistory,
                {
                    date: new Date().toISOString(),
                    user: user?.name || 'System',
                    team: 'System',
                    field: 'Khôi phục',
                    oldValue: 'Đã hủy',
                    newValue: 'Đang thực hiện'
                }
            ]
        };

        try {
            const apiUpdated = await contractsApi.update(id, updated);
            setContracts(prev => prev.map(c => c.id === id ? apiUpdated : c));
        } catch (error) {
            console.error('[ContractContext] Failed to restore contract:', error);
        }
    };

    const migrateContractPackage = (id: string, c: Contract) => {
        updateContract(c);
        return c.id;
    };

    // Customer CRUD — API only
    const updateCustomer = async (cust: CustomerProfile) => {
        try {
            const updated = await customersApi.update(cust.id, cust);
            setCustomers(prev => prev.map(c => c.id === cust.id ? updated : c));
            setLeads(prev => prev.map(l => l.id === cust.id ? updated : l));
        } catch (error) {
            console.error('[ContractContext] Failed to update customer:', error);
        }
    };

    const addLead = async (lead: any) => {
        const newLead = {
            ...lead,
            id: `lead-${Date.now()}`,
            status: 'Lead',
            receivedDate: new Date().toISOString()
        };

        try {
            const created = await customersApi.create(newLead);
            setLeads(prev => [...prev, created]);
            setCustomers(prev => [...prev, created]);
        } catch (error) {
            console.error('[ContractContext] Failed to add lead:', error);
        }
    };

    // Gallery — optimistic local save + API persist
    const addGalleryAlbum = async (a: any): Promise<boolean> => {
        const newAlbum = { ...a, id: `alb-${Date.now()}` };
        // Optimistic: add to local state immediately so UI updates right away
        setGalleryAlbums(prev => [...prev, newAlbum]);
        try {
            const created = await galleryApi.createAlbum(newAlbum);
            // Replace optimistic entry with server response
            setGalleryAlbums(prev => prev.map(alb => alb.id === newAlbum.id ? created : alb));
        } catch (error: any) {
            console.error('[ContractContext] Failed to save gallery album to API:', error);
            console.error('[ContractContext] Album data kept in local state. Will be lost on page reload unless API is fixed.');
            // Album stays in local state — user sees it immediately
        }
        return true;
    };

    const updateGalleryAlbum = async (a: any) => {
        // Optimistic update
        setGalleryAlbums(prev => prev.map(al => al.id === a.id ? a : al));
        try {
            const updated = await galleryApi.updateAlbum(a.id, a);
            setGalleryAlbums(prev => prev.map(al => al.id === a.id ? updated : al));
        } catch (error) {
            console.error('[ContractContext] Failed to update gallery album:', error);
        }
    };

    const deleteGalleryAlbum = async (id: string) => {
        // Find album to get photo URLs before removing
        const album = galleryAlbums.find(al => al.id === id);
        // Optimistic: remove from state immediately
        setGalleryAlbums(prev => prev.filter(al => al.id !== id));
        try {
            await galleryApi.deleteAlbum(id);
            // Clean up photos from Storage
            if (album?.photos?.length) {
                await deleteStorageUrls(album.photos.map((p: any) => typeof p === 'string' ? p : p?.url));
            }
        } catch (error) {
            console.error('[ContractContext] Failed to delete gallery album:', error);
        }
    };

    // Catalogs — local for now (no API endpoint)
    const addCatalog = (c: any) => setCatalogs(prev => [...prev, { ...c, id: `cat-${Date.now()}`, uploadDate: new Date().toISOString() }]);
    const deleteCatalog = async (id: string) => {
        const catalog = catalogs.find(c => c.id === id);
        setCatalogs(prev => prev.filter(c => c.id !== id));
        if (catalog?.pdfUrl) {
            await deleteStorageUrls([catalog.pdfUrl]);
        }
    };

    // Concept Shoots — API only
    const addConceptShoot = async (s: any) => {
        try {
            const created = await scheduleApi.createConceptShoot(s);
            setConceptShoots(prev => [...prev, created]);
        } catch (error) {
            console.error('[ContractContext] Failed to add concept shoot:', error);
        }
    };

    const updateConceptShoot = async (s: any) => {
        try {
            const updated = await scheduleApi.updateConceptShoot(s.id, s);
            setConceptShoots(prev => prev.map(sh => sh.id === s.id ? updated : sh));
        } catch (error) {
            console.error('[ContractContext] Failed to update concept shoot:', error);
        }
    };

    // Ad-Hoc Events — API only
    const addAdHocEvent = async (e: any) => {
        try {
            const created = await scheduleApi.createEvent(e);
            setAdHocEvents(prev => [...prev, created]);
        } catch (error) {
            console.error('[ContractContext] Failed to add ad-hoc event:', error);
        }
    };

    return (
        <ContractContext.Provider value={{
            contracts, setContracts, updateContract, saveContract, deleteContract, restoreContract, migrateContractPackage,
            customers, updateCustomer, leads, addLead,
            comboPackages, setComboPackages,
            galleryAlbums, addGalleryAlbum, updateGalleryAlbum, deleteGalleryAlbum,
            catalogs, addCatalog, deleteCatalog,
            conceptShoots, addConceptShoot, updateConceptShoot,
            musicLibrary, setMusicLibrary,
            adHocEvents, addAdHocEvent,
            isLoading,
            hasInitialized
        }}>
            {children}
        </ContractContext.Provider>
    );
};

export const useContractContext = () => {
    const context = useContext(ContractContext);
    if (!context) throw new Error("useContractContext must be used within ContractProvider");
    return context;
};
