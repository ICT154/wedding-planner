import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import {
  woComparisons,
  budgetItems,
  vendors,
  vendorPackages,
  tasks,
  masterServices,
} from '$lib/server/db/schema';
import { eq, asc, desc } from 'drizzle-orm';
import { ok, forbidden, validationError } from '$lib/server/utils/response';
import { requireMember, requireOwner } from '$lib/server/utils/guards';
import { generateId } from '$lib/server/utils/ulid';
import { DEFAULT_SERVICES } from '$lib/server/constants/services';
import { z } from 'zod';

// GET /api/weddings/:id/wo-comparison
export const GET: RequestHandler = async ({ params, locals }) => {
  const guard = requireMember(locals);
  if (!guard.ok) return guard.error;
  if (guard.weddingId !== params.id) return forbidden();

  const weddingId = params.id;

  // 1. Ensure master services exist (auto-seed if empty)
  let servicesList = await db
    .select()
    .from(masterServices)
    .where(eq(masterServices.weddingId, weddingId))
    .orderBy(asc(masterServices.sortOrder), asc(masterServices.name));

  if (servicesList.length === 0) {
    for (const item of DEFAULT_SERVICES) {
      await db.insert(masterServices).values({
        id: generateId(),
        weddingId,
        name: item.name,
        category: item.category,
        sortOrder: item.sortOrder,
        isDefault: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }

    servicesList = await db
      .select()
      .from(masterServices)
      .where(eq(masterServices.weddingId, weddingId))
      .orderBy(asc(masterServices.sortOrder), asc(masterServices.name));
  }

  // Helper to identify WO category (supports 'wo', 'Wedding Organizer (WO)', etc.)
  const isWoCategory = (cat: string | null | undefined): boolean => {
    if (!cat) return false;
    const c = cat.toLowerCase().trim();
    return c === 'wo' || c.includes('wedding organizer') || c.includes('(wo)');
  };

  // 2. Fetch all WO vendors
  const allWoVendors = await db
    .select()
    .from(vendors)
    .where(eq(vendors.weddingId, weddingId));

  const woVendorsOnly = allWoVendors.filter((v) => isWoCategory(v.category));

  // 3. Fetch all packages for WO vendors
  const woVendorIds = woVendorsOnly.map((v) => v.id);
  const allPackages = woVendorIds.length > 0
    ? await db.select().from(vendorPackages)
    : [];

  const packagesByVendor = woVendorsOnly.map((vendor) => {
    const pkgs = allPackages
      .filter((p) => p.vendorId === vendor.id)
      .map((p) => {
        let inc: string[] = [];
        let exc: string[] = [];
        try {
          inc = p.inclusions ? JSON.parse(p.inclusions) : [];
        } catch {
          inc = p.inclusions ? p.inclusions.split(',').map((s) => s.trim()) : [];
        }
        try {
          exc = p.exclusions ? JSON.parse(p.exclusions) : [];
        } catch {
          exc = p.exclusions ? p.exclusions.split(',').map((s) => s.trim()) : [];
        }
        return {
          id: p.id,
          vendorId: p.vendorId,
          name: p.name,
          price: p.price ?? 0,
          capacity: p.capacity ?? 0,
          inclusions: inc,
          exclusions: exc,
          isSelected: Boolean(p.isSelected),
        };
      });

    return {
      id: vendor.id,
      name: vendor.name,
      status: vendor.status,
      contactName: vendor.contactName,
      contactPhone: vendor.contactPhone,
      location: vendor.location,
      notes: vendor.notes,
      packages: pkgs,
    };
  });

  // 4. Determine selected package
  let selectedPkg: any = null;
  let selectedVendor: any = null;

  for (const v of packagesByVendor) {
    const sel = v.packages.find((p) => p.isSelected);
    if (sel) {
      selectedPkg = sel;
      selectedVendor = v;
      break;
    }
  }

  // Fallback to first available package or woComparisons record
  if (!selectedPkg && packagesByVendor.length > 0 && packagesByVendor[0].packages.length > 0) {
    selectedPkg = packagesByVendor[0].packages[0];
    selectedVendor = packagesByVendor[0];
  }

  // 5. Fetch live DIY metrics
  const allItems = await db
    .select()
    .from(budgetItems)
    .where(eq(budgetItems.weddingId, weddingId));

  const allTasks = await db
    .select()
    .from(tasks)
    .where(eq(tasks.weddingId, weddingId));

  const diyTotalCost = allItems.reduce(
    (sum, item) => sum + (item.negotiatedCost ?? item.plannedCost ?? 0),
    0
  );

  const nonWoVendors = allWoVendors.filter((v) => !isWoCategory(v.category));
  const bookedVendorsCount = nonWoVendors.filter((v) => v.status === 'booked').length;
  const diyVendorCount = Math.max(1, bookedVendorsCount || nonWoVendors.length);
  const diyTaskCount = allTasks.length;
  const diyCoordHours = Math.max(8, Math.round(diyVendorCount * 2.5));
  const riskLevel: 'low' | 'medium' | 'high' =
    diyVendorCount > 8 ? 'high' : diyVendorCount > 4 ? 'medium' : 'low';

  // 6. Selected WO package metrics
  const woPrice = selectedPkg?.price ?? 165000000;
  const woHours = 3;
  const includedServices: string[] = selectedPkg?.inclusions ?? [];
  const excludedServices: string[] = selectedPkg?.exclusions ?? [];

  // Gap analysis: services in master data not included in the selected package
  const missingServices = servicesList
    .map((s) => s.name)
    .filter((name) => !includedServices.includes(name));

  const comparison = {
    selectedPackage: selectedPkg
      ? {
          ...selectedPkg,
          vendorName: selectedVendor?.name || 'Wedding Organizer',
          vendorStatus: selectedVendor?.status,
          estimatedCoordHoursPerWeek: woHours,
        }
      : null,
    wo: {
      packagePrice: woPrice,
      includedServices,
      excludedServices,
      vendorsManaged: 1,
      estimatedCoordHoursPerWeek: woHours,
      userEffortDescription: selectedPkg
        ? `Koordinasi terpusat melalui tim ${selectedVendor?.name || 'Wedding Organizer'}. Pasangan cukup hadir saat technical meeting, fitting, & food tasting.`
        : 'Koordinasi terpusat dengan 1 WO.',
    },
    diy: {
      totalCost: diyTotalCost,
      vendorCount: diyVendorCount,
      taskCount: diyTaskCount,
      estimatedCoordHoursPerWeek: diyCoordHours,
      riskLevel,
    },
    comparison: {
      costDifference: woPrice - diyTotalCost, // positive = DIY cheaper
      effortDifference: Math.round(diyCoordHours - woHours), // positive = DIY requires more hours
      vendorDifference: diyVendorCount - 1,
      missingServicesCount: missingServices.length,
      missingServices,
    },
  };

  return ok({
    woVendors: packagesByVendor,
    masterServices: servicesList,
    comparison,
  });
};

// POST /api/weddings/:id/wo-comparison (compatibility handler)
export const POST: RequestHandler = async ({ params, request, locals }) => {
  const guard = requireOwner(locals);
  if (!guard.ok) return guard.error;
  if (guard.weddingId !== params.id) return forbidden();

  const body = await request.json().catch(() => null);
  if (!body) return ok({});

  // If selecting a package
  if (body.action === 'select_package' && body.packageId) {
    // Unset other packages
    const allPkgs = await db.select().from(vendorPackages);
    for (const p of allPkgs) {
      if (p.isSelected) {
        await db.update(vendorPackages).set({ isSelected: false }).where(eq(vendorPackages.id, p.id));
      }
    }

    await db
      .update(vendorPackages)
      .set({ isSelected: true })
      .where(eq(vendorPackages.id, body.packageId));

    return ok({ success: true, selectedPackageId: body.packageId });
  }

  return ok({ success: true });
};
