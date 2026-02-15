
import React, { useMemo } from 'react';
import { Contract, ComboPackage, StudioInfo } from '../../../../types';
import { numberToVietnameseText } from '../../../../utils/textUtils';
import { generatePaymentSchedule, generateContractRevenueBreakdown } from '../../../../utils/financialUtils';
import { useSettings, usePersonnel } from '../../../../contexts/AppContext';

interface PrintableContractProps {
    contract: Contract;
    studioInfo: StudioInfo;
}

const formatDate = (dateString?: string): string => {
    if (!dateString) return '.../.../....';
    try {
        const d = new Date(dateString);
        // Adjust for timezone offset
        const timezoneOffset = d.getTimezoneOffset() * 60000;
        const localDate = new Date(d.getTime() + timezoneOffset);
        return `${String(localDate.getDate()).padStart(2, '0')}/${String(localDate.getMonth() + 1).padStart(2, '0')}/${localDate.getFullYear()}`;
    } catch {
        return dateString;
    }
};

// Helper function to pad numbers less than 10 with a leading zero
const padZero = (num: number): string => {
    return num < 10 ? `0${num}` : `${num}`;
};

const PrintableContract: React.FC<PrintableContractProps> = ({ contract, studioInfo }) => {
    const { contractConfig } = useSettings();
    const { staffList } = usePersonnel();

    const mainPackageItem = (contract.items || []).find(i => i.type === 'Gói Combo');
    const mainPackage = mainPackageItem?.item as ComboPackage | undefined;

    // --- Logic Representative (Phó giám đốc) ---
    const representative = useMemo(() => {
        const viceDirector = staffList.find(s => s.title === 'Phó giám đốc');
        if (viceDirector) {
            return {
                name: viceDirector.name,
                role: viceDirector.title
            };
        }
        return {
            name: contractConfig.representative,
            role: contractConfig.representativeRole
        };
    }, [staffList, contractConfig]);

    // --- 1. Payment Details Logic (Detailed Breakdown) ---
    const paymentBreakdown = useMemo(() => {
        // Use the centralized utility to get ALL items including hidden extras (travel fee, upgrades, extra services)
        return generateContractRevenueBreakdown({
            items: contract.items,
            cachedConfig: contract.cachedConfig
        });
    }, [contract]);

    // Separate breakdown for display
    const comboLines = paymentBreakdown.filter(i => i.type === 'combo');
    const extraLines = paymentBreakdown.filter(i => i.type === 'extra' || i.type === 'compensation_in');
    const discountLines = paymentBreakdown.filter(i => i.type === 'discount');

    const { total } = useMemo(() => {
        const totalPaid = (contract.paymentHistory || []).reduce((sum, p) => sum + p.amount, 0);
        return {
            total: contract.finalAmount,
            paid: totalPaid,
            remaining: contract.finalAmount - totalPaid
        };
    }, [contract]);

    const displaySchedule = useMemo(() => {
        return generatePaymentSchedule(contract.finalAmount, 0, contract.items || [], contract.cachedConfig, contract.creationDate);
    }, [contract]);

    // --- Helper: Render Package Details (Split Column) ---
    const renderPackageDetails = () => {
        if (!mainPackage) return null;

        const leftColumn: React.ReactElement[] = [];
        const rightColumn: React.ReactElement[] = [];

        // --- LEFT COLUMN: STUDIO INFO & PRODUCTS ---
        leftColumn.push(
            <li key="pkg-name" style={{ listStyle: 'none', marginBottom: '3px' }}>
                <span style={{ fontWeight: 'bold' }}>1. Gói dịch vụ: </span>
                <span className="font-bold uppercase">{mainPackage.name}</span>
            </li>
        );

        leftColumn.push(
            <li key="header-shoot-info" style={{ listStyle: 'none', fontWeight: 'bold', marginTop: '3px', textDecoration: 'underline' }}>
                THÔNG TIN NGÀY CHỤP:
            </li>
        );

        leftColumn.push(
            <li key="shoot-duration">- Thời gian (Makeup + Chụp): <strong>{mainPackage.shootInfo.duration} giờ (dự kiến)</strong></li>
        );
        if (mainPackage.shootInfo.concepts) {
            leftColumn.push(<li key="shoot-concepts">- Số concept: <strong>{padZero(mainPackage.shootInfo.concepts)}</strong></li>);
        }
        if (mainPackage.shootInfo.costumes) {
            leftColumn.push(<li key="shoot-costumes">- Trang phục chụp: <strong>{padZero(mainPackage.shootInfo.costumes)}</strong></li>);
        }
        if (mainPackage.shootInfo.maxMembers) {
            leftColumn.push(<li key="shoot-members">- Số người tối đa: <strong>{padZero(mainPackage.shootInfo.maxMembers)}</strong></li>);
        }

        leftColumn.push(
            <li key="header-products" style={{ listStyle: 'none', fontWeight: 'bold', marginTop: '6px', textDecoration: 'underline' }}>
                SẢN PHẨM:
            </li>
        );

        leftColumn.push(
            <li key="prod-edited">
                - Ảnh sửa: <strong>{padZero(mainPackage.productInfo.editedPhotos)} ảnh (Đã bao gồm ảnh chọn in)</strong>
            </li>
        );
        mainPackage.productInfo.includedPrints.forEach((p, idx) => {
            leftColumn.push(<li key={`prod-print-${idx}`}>- {padZero(p.quantity)} x {p.name}</li>);
        });

        if (mainPackageItem?.shootDayInfo?.date || mainPackageItem?.productHandoverInfo?.printedProductInfo.returnDate) {
            leftColumn.push(<li key="calendar-header-left" style={{ listStyle: 'none', fontWeight: 'bold', marginTop: '6px', textDecoration: 'underline' }}>LỊCH TRÌNH:</li>);
            if (mainPackageItem?.shootDayInfo?.date) {
                leftColumn.push(<li key="cal-shoot" style={{ listStyle: 'none' }}>• Chụp: {formatDate(mainPackageItem.shootDayInfo.date)}</li>);
            }
            if (mainPackageItem?.productHandoverInfo?.printedProductInfo.returnDate) {
                leftColumn.push(<li key="cal-return" style={{ listStyle: 'none' }}>• Trả ảnh: {formatDate(mainPackageItem.productHandoverInfo.printedProductInfo.returnDate)}</li>);
            }
        }

        // --- RIGHT COLUMN: EVENT DAYS INFO ---
        rightColumn.push(
            <li key="header-spacer" style={{ listStyle: 'none', marginBottom: '3px', visibility: 'hidden' }}>
                <span>Spacer</span>
            </li>
        );

        rightColumn.push(
            <li key="header-event-info" style={{ listStyle: 'none', fontWeight: 'bold', marginTop: '3px', textDecoration: 'underline' }}>
                NGÀY TỔ CHỨC (QUÀ TẶNG):
            </li>
        );

        const renderEventDayLines = (title: string, dayConfig: any, dayDate?: string) => {
            const lines: React.ReactElement[] = [];
            if (!dayConfig) return lines;

            lines.push(<li key={`header-${title}`} style={{ listStyle: 'none', fontWeight: 'bold', marginTop: '3px', textTransform: 'uppercase' }}>* {title} {dayDate ? `(${formatDate(dayDate)})` : ''}:</li>);

            if (dayConfig.makeupSessions > 0) {
                let mkStr = `- Makeup: ${padZero(dayConfig.makeupSessions)} lần`;
                if (dayConfig.makeupLocation === 'Tại studio') {
                    mkStr += ' (Tại Studio)';
                } else {
                    let details = 'Tại nhà';
                    if (dayConfig.maxTravelDistance) details += ` - Hỗ trợ ${dayConfig.maxTravelDistance}km`;
                    mkStr += ` (${details})`;
                }
                // Add Note regarding deduction without parentheses
                mkStr += " * Không dùng trừ 200k";
                lines.push(<li key={`${title}-makeup`}>{mkStr}</li>);
            }
            if (dayConfig.photography) {
                lines.push(<li key={`${title}-photo`}>- Chụp ảnh phóng sự</li>);
            }

            // Update Costumes with "Mượn" prefix and padded numbers
            if (dayConfig.brideAoDai) lines.push(<li key={`${title}-brideAoDai`}>- Mượn Áo dài CD: {padZero(dayConfig.brideAoDai)}</li>);
            if (dayConfig.groomAoDai) lines.push(<li key={`${title}-groomAoDai`}>- Mượn Áo dài CR: {padZero(dayConfig.groomAoDai)}</li>);

            if (dayConfig.groomsmenAoDai) lines.push(<li key={`${title}-groomsmenAoDai`}>- Mượn Bê lễ Nam: {padZero(dayConfig.groomsmenAoDai)} (tối đa)</li>);
            if (dayConfig.bridesmaidsAoDai) lines.push(<li key={`${title}-bridesmaidsAoDai`}>- Mượn Bê lễ Nữ: {padZero(dayConfig.bridesmaidsAoDai)} (tối đa)</li>);

            if (dayConfig.brideDress) {
                let dressStr = `- Mượn Váy cưới: ${padZero(dayConfig.brideDress)}`;
                if (dayConfig.maxBrideDressValue) {
                    // Format value to millions/billions for cleaner look e.g., 3.500.000 -> 3,5tr
                    const val = dayConfig.maxBrideDressValue;
                    const formattedVal = val >= 1000000
                        ? `${(val / 1000000).toLocaleString('vi-VN')}tr`
                        : `${(val / 1000).toLocaleString('vi-VN')}k`;

                    dressStr += ` (giá trị tối đa ${formattedVal})`;
                }
                lines.push(<li key={`${title}-brideDress`}>{dressStr}</li>);
            }

            if (dayConfig.groomSuit) lines.push(<li key={`${title}-groomSuit`}>- Mượn Vest CR: {padZero(dayConfig.groomSuit)}</li>);

            return lines;
        };

        if (mainPackage.eventDays?.engagement) {
            rightColumn.push(...renderEventDayLines('Ăn Hỏi', mainPackage.eventDays.engagement, mainPackageItem?.studioWeddingDetails?.engagementDay.date));
        }
        if (mainPackage.eventDays?.wedding) {
            rightColumn.push(...renderEventDayLines('Ngày Cưới', mainPackage.eventDays.wedding, mainPackageItem?.studioWeddingDetails?.weddingDay.date));
        }

        // --- PSC CONFIG RENDERING ---
        if (mainPackage.category === 'PSC' && mainPackage.pscConfig) {
            const { structure, photoCount } = mainPackage.pscConfig;
            const countStr = photoCount > 1 ? ` (${photoCount} máy)` : '';

            if (structure === 'engagement' || structure === 'combined') {
                rightColumn.push(
                    <li key="psc-eng-header" style={{ listStyle: 'none', fontWeight: 'bold', marginTop: '3px', textTransform: 'uppercase' }}>
                        * ĂN HỎI {mainPackageItem?.studioWeddingDetails?.engagementDay?.date ? `(${formatDate(mainPackageItem.studioWeddingDetails.engagementDay.date)})` : ''}:
                    </li>
                );
                rightColumn.push(<li key="psc-eng-photo">- Chụp ảnh phóng sự{countStr}</li>);
            }

            if (structure === 'wedding' || structure === 'combined') {
                rightColumn.push(
                    <li key="psc-wed-header" style={{ listStyle: 'none', fontWeight: 'bold', marginTop: '3px', textTransform: 'uppercase' }}>
                        * NGÀY CƯỚI {mainPackageItem?.studioWeddingDetails?.weddingDay?.date ? `(${formatDate(mainPackageItem.studioWeddingDetails.weddingDay.date)})` : ''}:
                    </li>
                );
                rightColumn.push(<li key="psc-wed-photo">- Chụp ảnh phóng sự{countStr}</li>);
            }
        }

        if (rightColumn.length === 2 && (mainPackage.category === 'Cưới Studio' || mainPackage.category === 'Couple')) {
            rightColumn.push(<li key="no-event" style={{ listStyle: 'none', fontStyle: 'italic' }}>Không bao gồm ngày lễ.</li>);
        }

        return (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div style={{ paddingRight: '5px', borderRight: '1px dashed #ccc' }}>
                    <ul style={{ paddingLeft: '5px', margin: '0' }}>{leftColumn}</ul>
                </div>
                <div>
                    <ul style={{ paddingLeft: '5px', margin: '0' }}>{rightColumn}</ul>
                </div>
            </div>
        );
    };

    return (
        <div id="printable-contract" className="bg-white text-black font-['Times_New_Roman'] leading-tight p-[1cm_1cm]">
            <style>
                {`
            @page { size: A4; margin: 0.8cm 1.5cm; } /* Reduced margins */
            @media print { 
                #printable-contract { padding: 0; font-family: "Times New Roman", Times, serif; } 
                .no-print { display: none; }
                .signature-section {
                    display: flex !important;
                    flex-direction: row !important;
                    justify-content: space-between !important;
                    page-break-inside: avoid;
                }
            }
            
            body {
                font-size: 9.5pt; /* Smaller font */
                line-height: 1.25; /* Tighter line height */
            }
            
            .header-company {
                text-align: center;
                font-weight: bold;
                font-size: 13pt;
                text-transform: uppercase;
                margin-bottom: 2px;
            }
            .header-slogan {
                text-align: center;
                font-style: italic;
                font-size: 9pt;
                margin-bottom: 2px;
            }
            .header-info {
                text-align: center;
                font-size: 9pt;
                margin-bottom: 8px;
            }
            
            .contract-title {
                text-align: center;
                font-weight: bold;
                font-size: 14pt;
                margin-top: 10px;
                margin-bottom: 2px;
                text-transform: uppercase;
            }
            .contract-number {
                text-align: center;
                font-weight: bold;
                font-size: 9pt;
                margin-bottom: 5px;
            }
            
            .section-title {
                font-weight: bold;
                text-transform: uppercase;
                margin-top: 10px;
                margin-bottom: 5px;
                font-size: 10pt;
                background-color: #f0f0f0;
                padding: 3px 5px;
                border-bottom: 1px solid #000;
            }
            
            .data-table {
                width: 100%;
                border-collapse: collapse;
                margin-top: 3px;
                margin-bottom: 3px;
                font-size: 9.5pt;
            }
            .data-table th, .data-table td {
                border: 1px solid #ccc;
                padding: 2px 4px; /* Reduced padding for tighter fit */
            }
            .data-table th {
                background-color: #f0f0f0;
                font-weight: bold;
                text-align: left;
            }
            .text-right { text-align: right; }
            .text-center { text-align: center; }
            
            .terms-content {
                text-align: justify;
                font-size: 9pt;
                line-height: 1.3;
                white-space: pre-wrap;
            }
            
            .divider-line {
                border-bottom: 1px solid #000;
                margin: 5px auto;
                width: 70%;
            }

            .signature-section {
                display: flex;
                flex-direction: row;
                justify-content: space-around;
                margin-top: 15px;
                page-break-inside: avoid;
            }
            .signature-box {
                text-align: center;
                width: 45%;
            }
            `}
            </style>

            {/* --- HEADER --- */}
            <div>
                <div className="header-company">{studioInfo.name}</div>
                <div className="header-slogan">{contractConfig.slogan}</div>
                <div className="header-info">
                    ĐC: {studioInfo.address}<br />
                    SĐT: {studioInfo.phone}
                </div>
                <div className="divider-line"></div>
            </div>

            <h1 className="contract-title">HỢP ĐỒNG DỊCH VỤ</h1>
            <div className="contract-number">Số: {contract.id}</div>

            <div style={{ textAlign: 'center', fontStyle: 'italic', fontSize: '9pt', marginBottom: '10px' }}>
                (Ngày lập: {formatDate(contract.creationDate)})
            </div>

            {/* --- BÊN A & BÊN B --- */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '8px', fontSize: '9.5pt' }}>
                <div>
                    <div style={{ fontWeight: 'bold', textDecoration: 'underline' }}>BÊN A (Cung cấp dịch vụ):</div>
                    <div>Đại diện: <span style={{ fontWeight: 'bold' }}>{representative.name}</span></div>
                    <div>Đ/C: {studioInfo.address}</div>
                    <div>SĐT: {studioInfo.phone}</div>
                </div>
                <div>
                    <div style={{ fontWeight: 'bold', textDecoration: 'underline' }}>BÊN B (Khách hàng):</div>
                    <div>Họ tên: <span style={{ fontWeight: 'bold' }}>{contract.customerInfo.name}</span></div>
                    <div>SĐT: {contract.customerInfo.phone}</div>
                    <div>Đ/C: {contract.customerInfo.address}</div>
                </div>
            </div>

            {/* --- I. NỘI DUNG DỊCH VỤ --- */}
            <div>
                <div className="section-title">I. NỘI DUNG DỊCH VỤ</div>

                {mainPackage ? (
                    <div style={{ marginBottom: '5px' }}>
                        {renderPackageDetails()}
                    </div>
                ) : (
                    <div style={{ fontStyle: 'italic', marginBottom: '5px' }}>Sử dụng dịch vụ lẻ (Xem chi tiết bảng giá trị).</div>
                )}
            </div>

            {/* --- II. GIÁ TRỊ HỢP ĐỒNG (Updated Detail) --- */}
            <div>
                <div className="section-title">II. GIÁ TRỊ HỢP ĐỒNG</div>
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Hạng mục / Diễn giải</th>
                            <th style={{ width: '130px', textAlign: 'center' }}>Thành tiền</th>
                        </tr>
                    </thead>
                    <tbody>
                        {/* 1. Main Combo */}
                        {comboLines.map((line, index) => (
                            <tr key={`combo-${index}`}>
                                <td style={{ fontWeight: 'bold' }}>{line.description}</td>
                                <td className="text-center">{line.amount.toLocaleString('vi-VN')}</td>
                            </tr>
                        ))}

                        {/* 2. Extras (Detailed) */}
                        {extraLines.length > 0 && (
                            <>
                                <tr>
                                    <td colSpan={2} style={{ fontStyle: 'italic', fontWeight: 'bold', backgroundColor: '#fafafa' }}>Phát sinh & Dịch vụ thêm:</td>
                                </tr>
                                {extraLines.map((line, index) => (
                                    <tr key={`extra-${index}`}>
                                        <td style={{ paddingLeft: '15px' }}>- {line.description}</td>
                                        <td className="text-center">{line.amount.toLocaleString('vi-VN')}</td>
                                    </tr>
                                ))}
                            </>
                        )}

                        {/* 3. Discounts */}
                        {discountLines.map((line, index) => (
                            <tr key={`disc-${index}`}>
                                <td style={{ fontStyle: 'italic' }}>{line.description}</td>
                                <td className="text-center">({Math.abs(line.amount).toLocaleString('vi-VN')})</td>
                            </tr>
                        ))}

                        <tr>
                            <td style={{ fontWeight: 'bold', textTransform: 'uppercase' }}>TỔNG CỘNG</td>
                            <td className="text-center" style={{ fontWeight: 'bold' }}>{total.toLocaleString('vi-VN')} đ</td>
                        </tr>
                    </tbody>
                </table>
                <div style={{ fontStyle: 'italic', marginTop: '2px', textAlign: 'right', fontSize: '9pt' }}>
                    (Bằng chữ: {numberToVietnameseText(contract.finalAmount)})
                </div>
            </div>

            {/* --- III. PHƯƠNG THỨC THANH TOÁN --- */}
            <div>
                <div className="section-title">III. PHƯƠNG THỨC THANH TOÁN</div>
                <table className="data-table">
                    <thead>
                        <tr>
                            <th style={{ width: '100px', textAlign: 'center' }}>Đợt</th>
                            <th style={{ width: '130px', textAlign: 'center' }}>Số tiền</th>
                            <th style={{ width: '90px', textAlign: 'center' }}>Hạn TT</th>
                            <th>Ghi chú</th>
                        </tr>
                    </thead>
                    <tbody>
                        {(contract.paymentHistory || []).map((p, i) => (
                            <tr key={`paid-${i}`}>
                                <td className="text-center">{p.notes || `Lần ${i + 1}`}</td>
                                <td className="text-center">{p.amount.toLocaleString('vi-VN')}</td>
                                <td className="text-center">{formatDate(p.date)}</td>
                                <td>Đã thu</td>
                            </tr>
                        ))}
                        {displaySchedule.filter(s => !(contract.paymentHistory || []).some(p => p.amount === s.amount && p.date === s.date)).map((s, i) => (
                            <tr key={`sched-${i}`}>
                                <td className="text-center">{s.name}</td>
                                <td className="text-center">{s.amount.toLocaleString('vi-VN')}</td>
                                <td className="text-center">{s.date ? formatDate(s.date) : '...'}</td>
                                <td>Chưa thu</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* --- IV. ĐIỀU KHOẢN CHUNG --- */}
            <div>
                <div className="section-title">IV. ĐIỀU KHOẢN CHUNG</div>
                <div className="terms-content">
                    {contractConfig.terms}
                </div>
            </div>

            <div className="signature-section">
                <div className="signature-box">
                    <p style={{ fontWeight: 'bold' }}>ĐẠI DIỆN BÊN A</p>
                    <div style={{ height: '50px' }}></div>
                    <p style={{ fontWeight: 'bold' }}>{representative.name}</p>
                </div>
                <div className="signature-box">
                    <p style={{ fontWeight: 'bold' }}>ĐẠI DIỆN BÊN B</p>
                    <div style={{ height: '50px' }}></div>
                    <p style={{ fontWeight: 'bold' }}>{contract.customerInfo.name}</p>
                </div>
            </div>
        </div>
    );
};

export default PrintableContract;
