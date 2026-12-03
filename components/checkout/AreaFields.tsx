"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "#root/components/ui/combobox";
import { Input } from "#root/components/ui/input";
import {
  type AreaCity,
  type AreaOption,
  type AreaStatus,
  cityOptions,
  governorateOptions,
} from "#root/shared/bosta/area-options";
import { filterAreaOptions } from "#root/shared/bosta/area-text";
import { cn } from "#root/lib/utils";
import { trpc } from "#root/shared/trpc/client";

export interface BostaAreas {
  status: AreaStatus;
  cities: AreaCity[];
}

export function useBostaAreas(): BostaAreas {
  const [areas, setAreas] = useState<BostaAreas>({ status: "loading", cities: [] });

  useEffect(() => {
    let cancelled = false;
    trpc.order.bosta.listShippingLocations
      .query()
      .then(({ cities }) => {
        if (!cancelled) {
          setAreas({ status: cities.length > 0 ? "ready" : "unavailable", cities });
        }
      })
      .catch(() => {
        if (!cancelled) setAreas({ status: "unavailable", cities: [] });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return areas;
}

const MAX_SHOWN = 150;

function AreaCombobox({
  id,
  options,
  selectedId,
  onSelect,
  placeholder,
  emptyText,
  disabled,
  invalid,
  className,
}: {
  id: string;
  options: AreaOption[];
  selectedId: string;
  onSelect: (option: AreaOption | null) => void;
  placeholder: string;
  emptyText: string;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
}) {
  const [query, setQuery] = useState("");
  // The list is portalled next to the input, not into <body>, so it stays
  // clickable and scrollable inside the dashboard's modal dialog and sheet.
  const containerRef = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.id === selectedId) ?? null;
  const shown = useMemo(
    () => filterAreaOptions(options, query).slice(0, MAX_SHOWN),
    [options, query],
  );

  return (
    <div ref={containerRef}>
      <Combobox<AreaOption>
        items={options}
        filteredItems={shown}
        value={selected}
        onValueChange={(option) => onSelect(option)}
        onInputValueChange={(text, details) =>
          setQuery(details.reason === "input-change" ? text : "")
        }
        itemToStringLabel={(option) => option.label}
        isItemEqualToValue={(a, b) => a.id === b.id}
        disabled={disabled}>
        <ComboboxInput
          id={id}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          autoComplete='off'
          className={cn("w-full", className)}
        />
        <ComboboxContent container={containerRef}>
          <ComboboxEmpty>{emptyText}</ComboboxEmpty>
          <ComboboxList>
            {(option: AreaOption) => (
              <ComboboxItem key={option.id} value={option}>
                <span className='flex min-w-0 flex-col'>
                  <span>{option.label}</span>
                  {option.hint && (
                    <span className='text-xs text-muted-foreground'>{option.hint}</span>
                  )}
                </span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  );
}

export interface AreaValue {
  state: string;
  city: string;
  districtId: string;
}

export interface AreaTexts {
  governorate: string;
  city: string;
  empty: string;
}

const DEFAULT_TEXTS: AreaTexts = {
  governorate: "Governorate",
  city: "City / Area",
  empty: "No matching area",
};

/**
 * Governorate + City comboboxes backed by Bosta's own area list. Falls back to
 * plain inputs when the list can't be loaded, so checkout is never blocked.
 * Renders two grid cells; the parent provides the grid.
 */
export function AreaFields({
  areas,
  value,
  onChange,
  errors,
  texts = DEFAULT_TEXTS,
  inputClassName,
}: {
  areas: BostaAreas;
  value: AreaValue;
  onChange: (value: AreaValue) => void;
  errors?: { state?: string; city?: string };
  texts?: AreaTexts;
  inputClassName?: string;
}) {
  const governorates = useMemo(() => governorateOptions(areas.cities), [areas.cities]);
  const cities = useMemo(
    () => cityOptions(areas.cities, value.state),
    [areas.cities, value.state],
  );
  const error = (message?: string) =>
    message && <p className='text-xs text-destructive'>{message}</p>;

  if (areas.status === "unavailable") {
    return (
      <>
        <div className='space-y-1.5'>
          <Input
            id='state'
            name='address-level1'
            autoComplete='address-level1'
            placeholder={texts.governorate}
            value={value.state}
            onChange={(e) => onChange({ ...value, state: e.target.value, districtId: "" })}
            className={cn(inputClassName, errors?.state && "border-destructive")}
          />
          {error(errors?.state)}
        </div>
        <div className='space-y-1.5'>
          <Input
            id='city'
            name='address-level2'
            autoComplete='address-level2'
            placeholder={texts.city}
            value={value.city}
            onChange={(e) => onChange({ ...value, city: e.target.value, districtId: "" })}
            className={cn(inputClassName, errors?.city && "border-destructive")}
          />
          {error(errors?.city)}
        </div>
      </>
    );
  }

  const loading = areas.status === "loading";

  return (
    <>
      <div className='space-y-1.5'>
        <AreaCombobox
          id='state'
          options={governorates}
          selectedId={value.state}
          onSelect={(option) =>
            onChange({ state: option?.id ?? "", city: "", districtId: "" })
          }
          placeholder={texts.governorate}
          emptyText={texts.empty}
          disabled={loading}
          invalid={!!errors?.state}
          className={inputClassName}
        />
        {error(errors?.state)}
      </div>
      <div className='space-y-1.5'>
        <AreaCombobox
          id='city'
          options={cities}
          selectedId={value.districtId}
          onSelect={(option) =>
            onChange({ ...value, city: option?.label ?? "", districtId: option?.id ?? "" })
          }
          placeholder={texts.city}
          emptyText={texts.empty}
          disabled={loading || !value.state}
          invalid={!!errors?.city}
          className={inputClassName}
        />
        {error(errors?.city)}
      </div>
    </>
  );
}
