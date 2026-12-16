export interface Supplier {
  id: string;
  name: string;
  contactEmail: string;
  contactPhone?: string;
  logoPath?: string;
  createdAt: Date;
}