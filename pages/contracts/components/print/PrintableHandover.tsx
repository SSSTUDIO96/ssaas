
import React, { useMemo } from 'react';
import { Contract, StudioInfo, SelectedItemCostume, PrintProduct } from '../../../../types';
import { initialInventoryItems } from '../../../../data/inventoryData';
import { initialPrintProducts } from '../../../../data/pricing/printProducts';

interface PrintableHandoverProps {
    contract: Contract;
    studioInfo: StudioInfo;
    selectedDate: string | null;
}

const formatDate = (dateString?: string): string => {
    if (!dateString) return '[CHƯA CÓ NGÀY]';
    try {
        const d = new Date(dateString);
        // Adjust for timezone offset
        const timezoneOffset = d.getTimezoneOffset() * 60000;
        const localDate = new Date(d.getTime() + timezoneOffset);
        return localDate.toLocaleDateString('vi-VN');
    } catch {
        return dateString;
    }
};

const getPrintProductFullName = (p: PrintProduct) => p.name;

const Lien: React.FC<{
    handoverGroups: { date: string, costumes: any[], accessories: any[], products: any[], returnDate?: string }[];
    contract: Contract;
    studioInfo: StudioInfo;
    isSecondLien?: boolean;
}> = ({ handoverGroups, contract, studioInfo, isSecondLien }) => (
    <div className="p-4">
        <h2 className="text-center font-bold text-base">BIÊN BẢN BÀN GIAO</h2>
        <p className="text-center text-xs italic mb-2">(Liên {isSecondLien ? '2: Khách hàng giữ' : '1: Studio giữ'})</p>

        <div className="text-xs space-y-1">
            <p><strong>Bên A (Giao): {studioInfo.name}</strong></p>
            <p><strong>Bên B (Nhận):</strong> {contract.customerInfo.name} - SĐT: {contract.customerInfo.phone}</p>
            <p><strong>Thuộc hợp đồng số:</strong> {contract.id}</p>
        </div>

        {handoverGroups.map(group => {
            let numeralIndex = 1;
            const hasCostumes = group.costumes.length > 0 || group.accessories.length > 0;
            const hasProducts = group.products.length > 0;
            
            return (
                <div key={group.date} className="mt-3">
                    <p className="font-bold text-sm underline decoration-1">HẠNG MỤC BÀN GIAO NGÀY: {formatDate(group.date)}</p>
                    
                    {hasCostumes && (
                        <div className="mt-1">
                            <p className="font-semibold text-xs">{numeralIndex++}. TRANG PHỤC & PHỤ KIỆN:</p>
                            <ul className="list-disc list-inside text-xs pl-2 space-y-0.5">
                                {group.costumes.map((item: string, index: number) => <li key={`costume-${index}`}>{item}</li>)}
                                {group.accessories.map((item: string, index: number) => <li key={`acc-${index}`}>{item}</li>)}
                            </ul>
                        </div>
                    )}
                    
                    {hasProducts && (
                        <div className="mt-1">
                            <p className="font-semibold text-xs">{numeralIndex++}. SẢN PHẨM ẢNH IN:</p>
                            <ul className="list-disc list-inside text-xs pl-2 space-y-0.5">
                                {group.products.map((item: any, index: number) => <li key={`prod-${index}`}>{item.quantity} x {item.name}</li>)}
                            </ul>
                        </div>
                    )}

                    <div className="mt-3">
                        <p className="font-bold text-sm underline decoration-1">LƯU Ý QUAN TRỌNG</p>
                        <ul className="list-decimal list-inside text-xs space-y-1 pl-2 mt-1">
                            <li>Bên B xác nhận đã nhận đủ và đúng các hạng mục được liệt kê ở trên.</li>
                            
                            {/* DYNAMIC TERMS BASED ON ITEMS */}
                            {hasCostumes ? (
                                <>
                                    <li><strong>Bảo quản:</strong> Bên B có trách nhiệm bảo quản trang phục, phụ kiện cẩn thận. Mọi hư hỏng, mất mát sẽ phải bồi thường theo quy định của studio.</li>
                                    <li><strong>Hoàn trả:</strong> Vui lòng trả đồ đúng hẹn vào ngày <strong className="text-sm border-b border-black">{group.returnDate ? formatDate(group.returnDate) : '.../.../....'}</strong>. Trả trễ sẽ tính phí phát sinh.</li>
                                </>
                            ) : (
                                hasProducts && (
                                    <li><strong>Kiểm tra:</strong> Quý khách vui lòng kiểm tra kỹ số lượng và xác nhận tình trạng sản phẩm (ảnh in, khung, album...) nguyên vẹn ngay tại quầy.</li>
                                )
                            )}
                        </ul>
                    </div>
                </div>
            );
        })}
        
        <div className="flex justify-around mt-4 text-center text-xs">
            <div><p className="font-bold">BÊN GIAO</p><p className="italic">(Ký, ghi rõ họ tên)</p></div>
            <div><p className="font-bold">BÊN NHẬN</p><p className="italic">(Ký, ghi rõ họ tên)</p></div>
        </div>
    </div>
);


const PrintableHandover: React.FC<PrintableHandoverProps> = ({ contract, studioInfo, selectedDate }) => {
    
    const handoverGroups = useMemo(() => {
        const groups: Map<string, {
            costumes: SelectedItemCostume[],
            products: { id: string, name: string, quantity: number, originalName?: string }[]
            returnDate?: string;
        }> = new Map();

        const mainPackageItem = contract.items.find(i => i.type === 'Gói Combo');
        if (!mainPackageItem) return [];

        // 1. Process Costumes
        const { studioWeddingDetails } = mainPackageItem;
        if (studioWeddingDetails) {
            [studioWeddingDetails.engagementDay, studioWeddingDetails.weddingDay].forEach(day => {
                if (day && day.pickupDate) {
                    if (!groups.has(day.pickupDate)) groups.set(day.pickupDate, { costumes: [], products: [] });
                    const group = groups.get(day.pickupDate)!;

                    Object.values(day.costumes).forEach(cat => {
                        if (Array.isArray(cat)) { // extraRentals
                            group.costumes.push(...cat);
                        } else if (cat && typeof cat === 'object' && Array.isArray((cat as any).items)) {
                            group.costumes.push(...(cat as any).items);
                        }
                    });
                    
                    if (day.returnDate) {
                        if (!group.returnDate || new Date(day.returnDate) > new Date(group.returnDate)) {
                            group.returnDate = day.returnDate;
                        }
                    }
                }
            });
        }
        
        // 2. Process Printed Products
        const { productHandoverInfo } = mainPackageItem;
        if (productHandoverInfo && productHandoverInfo.printedProductInfo.returnDate) {
            const pickupDate = productHandoverInfo.printedProductInfo.returnDate;
            if (!groups.has(pickupDate)) groups.set(pickupDate, { costumes: [], products: [] });

            const finalProductsList = [];
            const upgradedQuantities = new Map<string, number>();
            
            productHandoverInfo.printedProductInfo.addedProducts.forEach(p => {
                if (p.upgradeFromId) upgradedQuantities.set(p.upgradeFromId, (upgradedQuantities.get(p.upgradeFromId) || 0) + p.quantity);
                finalProductsList.push({ ...p, isAdded: true });
            });

            productHandoverInfo.printedProductInfo.includedProducts.forEach(p => {
                const upgradedCount = upgradedQuantities.get(p.id) || 0;
                const remainingCount = p.quantity - upgradedCount;
                if (remainingCount > 0) finalProductsList.push({ ...p, quantity: remainingCount, isAdded: false });
            });
            
            groups.get(pickupDate)!.products = finalProductsList;
        }

        const allSortedGroups = Array.from(groups.entries())
            .sort((a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime())
            .map(([date, data]) => {

                // 1. Separate costumes from accessories
                const { costumes: costumeItems, accessories: accessoryItems } = data.costumes.reduce((acc, costume) => {
                    const masterItem = initialInventoryItems.find(i => i.id === costume.inventoryItemId);
                    if (masterItem) {
                        if (masterItem.category === 'Phụ kiện') {
                            acc.accessories.push(costume);
                        } else {
                            acc.costumes.push(costume);
                        }
                    }
                    return acc;
                }, { costumes: [] as SelectedItemCostume[], accessories: [] as SelectedItemCostume[] });

                // 2. Group costumes by name and format them
                const groupedCostumesByName = costumeItems.reduce((acc, costume) => {
                    const masterItem = initialInventoryItems.find(i => i.id === costume.inventoryItemId);
                    
                    if (masterItem) {
                        const groupKey = masterItem.itemType?.includes('bê lễ')
                            ? `${masterItem.itemType}::${masterItem.name}`
                            : masterItem.name;
    
                        if (!acc[groupKey]) {
                            acc[groupKey] = [];
                        }
                        acc[groupKey].push(costume);
                    }
                    return acc;
                }, {} as Record<string, SelectedItemCostume[]>);

                const formattedCostumes: string[] = Object.entries(groupedCostumesByName).map(([groupKey, items]) => {
                    const masterItem = initialInventoryItems.find(i => i.id === items[0].inventoryItemId)!;
                    const name = masterItem.name;
                    
                    const cd = items.find(c => initialInventoryItems.find(i => i.id === c.inventoryItemId)?.itemType === 'Áo dài cô dâu');
                    const cr = items.find(c => initialInventoryItems.find(i => i.id === c.inventoryItemId)?.itemType === 'Áo dài chú rể');
                    
                    if (cd && cr && items.length === 2 && cd.quantity === 1 && cr.quantity === 1) {
                        return `1 x Áo dài CD CR ${name} (Size CD: ${cd.size || 'N/A'}, Size CR: ${cr.size || 'N/A'})`;
                    }

                    const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
                    const sizeCounts = items.reduce((acc, item) => {
                        const sizeKey = item.size || 'N/A';
                        acc[sizeKey] = (acc[sizeKey] || 0) + item.quantity;
                        return acc;
                    }, {} as Record<string, number>);
                    
                    const sizeBreakdown = Object.entries(sizeCounts)
                        .map(([size, count]) => `Size ${size}: ${count}`)
                        .join(', ');
                    
                    return `${totalQuantity} x ${name} (Gồm: ${sizeBreakdown})`;
                });
                
                // 3. Group accessories by name
                const groupedAccessories = accessoryItems.reduce((acc, accItem) => {
                    if (!acc[accItem.name]) {
                        acc[accItem.name] = 0;
                    }
                    acc[accItem.name] += accItem.quantity;
                    return acc;
                }, {} as Record<string, number>);

                const formattedAccessories: string[] = Object.entries(groupedAccessories).map(([name, quantity]) => `${quantity} x ${name}`);


                return {
                    date,
                    costumes: formattedCostumes,
                    accessories: formattedAccessories,
                    products: data.products,
                    returnDate: data.returnDate,
                };
            });
        
        return allSortedGroups.filter(g => !selectedDate || g.date === selectedDate);

    }, [contract.items, selectedDate]);
    
    if (handoverGroups.length === 0) {
        return <div className="p-8 text-center text-sm">Không có thông tin bàn giao cho ngày {selectedDate ? formatDate(selectedDate) : 'này'}.</div>;
    }

    return (
        <div id="printable-handover" className="bg-white text-black font-['Times_New_Roman'] leading-5 h-full flex flex-col">
            <div className="h-1/2 overflow-hidden">
                <Lien handoverGroups={handoverGroups} contract={contract} studioInfo={studioInfo} />
            </div>
            <div className="border-t-2 border-dashed border-black mx-4"></div>
            <div className="h-1/2 overflow-hidden">
                <Lien handoverGroups={handoverGroups} contract={contract} studioInfo={studioInfo} isSecondLien />
            </div>
        </div>
    );
};

export default PrintableHandover;
