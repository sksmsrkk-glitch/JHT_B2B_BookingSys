// Shared CSV mapping schema. No server, provider or database imports.
export const fareCsvEntities=['fares','fare_inventory','fare_return_times','fare_calendar'] as const;
export const fareCsvFields={
 fares:['productExternalId','optionExternalId','externalId','kind','name','enabled','price','remarks','minAgeValue','minAgeUnit','maxAgeValue','maxAgeUnit','priceConfigured'],
 fare_inventory:['productExternalId','optionExternalId','fareExternalId','poolExternalId','slotExternalId','poolSlotExternalId'],
 fare_return_times:['productExternalId','optionExternalId','fareExternalId','time','description'],
 fare_calendar:['productExternalId','optionExternalId','fareExternalId','slotExternalId','date','price','quota','blackout','note'],
} as const;
export const requiredFareCsvFields={
 fares:['productExternalId','optionExternalId','externalId','kind','price'],
 fare_inventory:fareCsvFields.fare_inventory,
 fare_return_times:['productExternalId','optionExternalId','fareExternalId','time'],
 fare_calendar:['productExternalId','optionExternalId','fareExternalId','slotExternalId','date'],
} as const;
