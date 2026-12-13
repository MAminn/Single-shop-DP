import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "#root/components/ui/button";
import { Input } from "#root/components/ui/input";
import { Label } from "#root/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#root/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "#root/components/ui/table";
import { trpc } from "#root/shared/trpc/client";
import { STORE_CURRENCY } from "#root/shared/config/branding";
import {
  RANGE_PRESETS,
  presetRange,
  type RangePreset,
} from "#root/shared/analytics/range-presets";

type Report = {
  days: { day: string; orders: number; cancelled: number; revenue: number }[];
  totals: {
    placed: number;
    cancelled: number;
    orders: number;
    revenue: number;
    avgOrderValue: number;
  };
};

const money = (n: number) =>
  `${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${STORE_CURRENCY}`;

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className='rounded-lg border p-4'>
      <p className='text-xs text-muted-foreground'>{label}</p>
      <p className='text-xl font-semibold'>{value}</p>
    </div>
  );
}

/** Orders and revenue for any days the admin picks. */
export function OrdersByDate() {
  const initial = presetRange("last7");
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [active, setActive] = useState<RangePreset | null>("last7");
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!from || !to) return;
    if (from > to) {
      setError("The start date is after the end date.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await trpc.analytics.ordersInRange.query({ from, to });
      if (res.success) setReport(res.result as Report);
      else setError("Could not load orders for these dates.");
    } catch {
      setError("Could not load orders for these dates.");
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const choosePreset = (id: RangePreset) => {
    const r = presetRange(id);
    setFrom(r.from);
    setTo(r.to);
    setActive(id);
  };

  return (
    <Card data-testid='orders-by-date'>
      <CardHeader>
        <CardTitle>Orders by date</CardTitle>
        <CardDescription>
          Pick any days to see how many orders came in. Days are counted in
          Cairo time.
        </CardDescription>
      </CardHeader>
      <CardContent className='space-y-4'>
        <div className='flex flex-wrap items-end gap-2'>
          {RANGE_PRESETS.map((p) => (
            <Button
              key={p.id}
              size='sm'
              variant={active === p.id ? "primary" : "outline"}
              onClick={() => choosePreset(p.id)}>
              {p.label}
            </Button>
          ))}
          <div className='flex items-end gap-2 ml-0 sm:ml-2'>
            <div className='space-y-1'>
              <Label htmlFor='range-from' className='text-xs'>
                From
              </Label>
              <Input
                id='range-from'
                type='date'
                value={from}
                max={to || undefined}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setActive(null);
                }}
                className='h-9 w-[150px]'
              />
            </div>
            <div className='space-y-1'>
              <Label htmlFor='range-to' className='text-xs'>
                To
              </Label>
              <Input
                id='range-to'
                type='date'
                value={to}
                min={from || undefined}
                onChange={(e) => {
                  setTo(e.target.value);
                  setActive(null);
                }}
                className='h-9 w-[150px]'
              />
            </div>
          </div>
          {loading && <Loader2 className='h-4 w-4 animate-spin text-muted-foreground' />}
        </div>

        {error && <p className='text-sm text-destructive'>{error}</p>}

        {report && !error && (
          <>
            <div className='grid gap-3 grid-cols-2 lg:grid-cols-4'>
              <Stat label='Orders' value={String(report.totals.orders)} />
              <Stat label='Revenue' value={money(report.totals.revenue)} />
              <Stat label='Average order' value={money(report.totals.avgOrderValue)} />
              <Stat label='Cancelled' value={String(report.totals.cancelled)} />
            </div>
            <p className='text-xs text-muted-foreground'>
              Orders and revenue leave out cancelled orders. {report.totals.placed}{" "}
              placed in total.
            </p>
            <div className='max-h-80 overflow-y-auto rounded-md border'>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Day</TableHead>
                    <TableHead className='text-right'>Orders</TableHead>
                    <TableHead className='text-right'>Cancelled</TableHead>
                    <TableHead className='text-right'>Revenue</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...report.days].reverse().map((d) => (
                    <TableRow key={d.day}>
                      <TableCell>{d.day}</TableCell>
                      <TableCell className='text-right'>
                        {d.orders - d.cancelled}
                      </TableCell>
                      <TableCell className='text-right'>{d.cancelled}</TableCell>
                      <TableCell className='text-right'>{money(d.revenue)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
