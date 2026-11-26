export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  image: string;
  grade: 'A' | 'B' | 'C';
  serviceLife: number;
  isEcoCertified: boolean;
  fabricType: string;
  origin: string;
  importerId: string;
  kebsCertified: boolean;
  measurements: {
    chest?: number;
    length?: number;
    shoulders?: number;
    waist?: number;
  };
  defects: string[];
  transparencyScore: number;
  status?: string;
  returnPointsEstimate?: number;
  createdAt?: string;
  vendor?: { id: string; name: string; location: string; isPro?: boolean };
}

export interface UserPurchase {
  id: string;
  product: Product;
  purchaseDate: string;
  serviceLifeEnd: string;
  daysRemaining: number;
  pointsEarnable: number;
}

export interface VendorStats {
  name: string;
  totalSales: number;
  escrowPending: number;
  creditScore: number;
  complianceRating: number;
  itemsSold: number;
  avatar: string;
}
