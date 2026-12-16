import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { CreateSupplierDto } from './dto/create-supplier.dto.js';
import { UpdateSupplierDto } from './dto/update-supplier.dto.js';
import { Supplier } from './entities/supplier.entity.js';

@Injectable()
export class SuppliersService {
  private readonly suppliers = new Map<string, Supplier>();

  create(dto: CreateSupplierDto): Supplier {
    if (this.findByName(dto.name)) {
      throw new ConflictException('Supplier name already exists');
    }
    const supplier: Supplier = { id: randomUUID(), createdAt: new Date(), ...dto };
    this.suppliers.set(supplier.id, supplier);
    return supplier;
  }

  findAll(): Supplier[] {
    return [...this.suppliers.values()];
  }

  findOne(id: string): Supplier {
    return this.getOrThrow(id);
  }

  update(id: string, dto: UpdateSupplierDto): Supplier {
    const supplier = this.getOrThrow(id);
    if (dto.name && dto.name !== supplier.name && this.findByName(dto.name)) {
      throw new ConflictException('Supplier name already exists');
    }
    Object.assign(supplier, dto);
    return supplier;
  }

  remove(id: string): void {
    this.getOrThrow(id);
    this.suppliers.delete(id);
  }

  setLogoPath(id: string, logoPath: string): Supplier {
    const supplier = this.getOrThrow(id);
    supplier.logoPath = logoPath;
    return supplier;
  }

  private findByName(name: string): Supplier | undefined {
    const normalized = name.trim().toLowerCase();
    return [...this.suppliers.values()].find((s) => s.name.toLowerCase() === normalized);
  }

  private getOrThrow(id: string): Supplier {
    const supplier = this.suppliers.get(id);
    if (!supplier) throw new NotFoundException('Supplier not found');
    return supplier;
  }
}