
const NUMBERS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];

function readGroup(group: string): string {
    const readDigit = [
        " Không", " Một", " Hai", " Ba", " Bốn", " Năm", " Sáu", " Bảy", " Tám", " Chín"
    ];
    let temp = "";
    if (group === "000") return "";
    temp += readDigit[parseInt(group[0])] + " Trăm";
    if (group[1] === "0") {
        if (group[2] === "0") return temp;
        temp += " Linh " + readDigit[parseInt(group[2])].trim();
    } else {
        if (group[1] === "1") temp += " Mười";
        else temp += readDigit[parseInt(group[1])] + " Mươi";

        if (group[2] === "1") {
            if (group[1] !== "0" && group[1] !== "1") temp += " Mốt";
            else temp += " Một";
        } else if (group[2] === "5") {
            temp += " Lăm";
        } else if (group[2] !== "0") {
            temp += readDigit[parseInt(group[2])];
        }
    }
    return temp;
}

export const formatCurrency = (amount: number | undefined): string => {
    if (amount === undefined || amount === null) return '0';
    return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};

export const parseCurrency = (value: string): number => {
    return parseInt(value.replace(/\./g, ''), 10) || 0;
};

export const readMoney = (number: number): string => {
    if (number === 0) return "Không đồng";
    let str = Math.abs(number).toString();
    const length = str.length;
    let result = "";
    let i = 0;

    // Check billions
    // A simple implementation logic for millions, billions etc.
    // Given the complexity of implementing robust Vietnamese number reading from scratch perfectly, 
    // I will use a simplified robust approach for common ranges (up to trillions).

    const dong = " đồng";

    // Simplest approach: use specific logic or split by thousands.
    // Let's implement a standard approach.

    let n = number;
    if (n === 0) return "Không" + dong;
    if (n < 0) {
        n = -n;
        result = "Âm ";
    }

    const ones = ['', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
    const tens = ['', 'mười', 'hai mươi', 'ba mươi', 'bốn mươi', 'năm mươi', 'sáu mươi', 'bảy mươi', 'tám mươi', 'chín mươi'];
    const scales = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];

    // Convert to string and pad to group of 3
    let s = n.toString();
    while (s.length % 3 !== 0) s = "0" + s;

    const groups = [];
    for (let i = 0; i < s.length; i += 3) {
        groups.push(s.substring(i, i + 3));
    }

    const groupCount = groups.length;
    let text = "";

    for (let i = 0; i < groupCount; i++) {
        const group = groups[i];
        const scale = scales[groupCount - 1 - i];

        const d1 = parseInt(group[0]);
        const d2 = parseInt(group[1]);
        const d3 = parseInt(group[2]);

        if (d1 === 0 && d2 === 0 && d3 === 0) continue;

        let groupText = "";

        // Hundreds
        if (d1 > 0 || text !== "") { // If not first group or hundreds is non-zero
            groupText += ones[d1] + " trăm ";
        }

        // Tens and Units
        if (d2 === 0 && d3 === 0) {
            // Even hundred
        } else if (d2 === 0 && d3 > 0) {
            if (groupText !== "") groupText += "linh ";
            groupText += ones[d3] + " ";
        } else if (d2 === 1) {
            groupText += "mười ";
            if (d3 === 1) groupText += "một ";
            else if (d3 === 5) groupText += "lăm ";
            else if (d3 > 0) groupText += ones[d3] + " ";
        } else {
            groupText += tens[d2] + " ";
            if (d3 === 1) groupText += "mốt "; // hai mươi mốt
            else if (d3 === 4) groupText += "tư "; // hai mươi tư
            else if (d3 === 5) groupText += "lăm "; // hai mươi lăm
            else if (d3 > 0) groupText += ones[d3] + " ";
        }

        text += groupText + scale + " ";
    }

    // Correct capitalization and spacing
    text = text.trim();
    if (text.length > 0) {
        text = text.charAt(0).toUpperCase() + text.slice(1);
    }

    return text + dong;
};
