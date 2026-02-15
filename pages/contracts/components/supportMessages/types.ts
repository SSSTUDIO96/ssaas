
import { Contract, ComboPackage, SelectedContractItem, StudioInfo } from '../../../../types';

export interface MessageTemplate {
    id: string;
    targetDate?: string;
    window: { before: number; after: number }; // Display window in days
    title: string;
    content: string;
}

export interface MessageContext {
    contract: Contract;
    pkg: ComboPackage | undefined;
    mainPackageItem: SelectedContractItem | undefined;
    studioInfo: StudioInfo;
    memberInfo: Record<string, any>;
    customerInfo: Contract['customerInfo'];
    today: Date;
}
