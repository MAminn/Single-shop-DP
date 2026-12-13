import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ArchiveRestore, Loader2, Search } from "lucide-react";
import { Link } from "#root/components/utils/Link";
import { Button } from "#root/components/ui/button";
import { Input } from "#root/components/ui/input";
import { Badge } from "#root/components/ui/badge";
import { Card, CardContent, CardHeader } from "#root/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "#root/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "#root/components/ui/alert-dialog";
import { trpc } from "#root/shared/trpc/client";
import { STORE_CURRENCY } from "#root/shared/config/branding";

type ArchivedRow = {
  id: string;
  orderId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  total: string;
  status: string;
  orderCreatedAt: string | Date;
  deletedBy: string | null;
  deletedAt: string | Date;
  items: { name: string; quantity: number }[];
};

const fmt = (d: string | Date) =>
  new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export function Page() {
  const [rows, setRows] = useState<ArchivedRow[]>([]);
  const [total, setTotal] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [toRestore, setToRestore] = useState<ArchivedRow | null>(null);
  const [restoring, setRestoring] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await trpc.order.archive.list.query({
        page,
        search: search.trim() || undefined,
      });
      if (res.success) {
        const data = res.result as {
          items: ArchivedRow[];
          total: number;
          pageSize: number;
        };
        setRows(data.items);
        setTotal(data.total);
        setPageSize(data.pageSize);
      } else {
        toast.error("Failed to load deleted orders");
      }
    } catch {
      toast.error("Failed to load deleted orders");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const restore = async () => {
    if (!toRestore) return;
    setRestoring(true);
    try {
      const res = await trpc.order.archive.restore.mutate({
        archiveId: toRestore.id,
      });
      if (res.success) {
        toast.success("Order restored");
        setToRestore(null);
        load();
      } else {
        toast.error(res.error || "Could not restore this order");
      }
    } catch {
      toast.error("Could not restore this order");
    } finally {
      setRestoring(false);
    }
  };

  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className='p-6 space-y-6 w-full'>
      <div className='flex items-center justify-between flex-wrap gap-2'>
        <div>
          <h1 className='text-2xl font-bold tracking-tight'>Deleted orders</h1>
          <p className='text-muted-foreground'>
            Orders that were deleted. Restore one to bring it back exactly as it
            was.
          </p>
        </div>
        <Button variant='outline' asChild>
          <Link href='/dashboard/orders'>Back to orders</Link>
        </Button>
      </div>

      <Card>
        <CardHeader className='pb-3'>
          <div className='flex items-center gap-2 w-full md:w-1/3'>
            <Search className='h-4 w-4 text-muted-foreground' />
            <Input
              placeholder='Name, email or phone'
              maxLength={100}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className='h-9'
            />
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className='flex justify-center py-10'>
              <Loader2 className='h-5 w-5 animate-spin text-muted-foreground' />
            </div>
          ) : rows.length === 0 ? (
            <p className='py-10 text-center text-sm text-muted-foreground'>
              No deleted orders.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Ordered</TableHead>
                  <TableHead>Deleted</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <div className='font-medium'>{row.customerName}</div>
                      <div className='text-xs text-muted-foreground'>
                        {row.customerPhone}
                      </div>
                      <div className='text-xs text-muted-foreground'>
                        {row.customerEmail}
                      </div>
                    </TableCell>
                    <TableCell className='text-sm'>
                      {row.items.map((i, idx) => (
                        <div key={idx}>
                          {i.quantity} × {i.name}
                        </div>
                      ))}
                    </TableCell>
                    <TableCell>
                      {Number(row.total).toFixed(2)} {STORE_CURRENCY}
                    </TableCell>
                    <TableCell>
                      <Badge variant='outline' className='capitalize'>
                        {row.status}
                      </Badge>
                    </TableCell>
                    <TableCell className='text-sm'>
                      {fmt(row.orderCreatedAt)}
                    </TableCell>
                    <TableCell className='text-sm'>
                      {fmt(row.deletedAt)}
                      {row.deletedBy && (
                        <div className='text-xs text-muted-foreground'>
                          by {row.deletedBy}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className='text-right'>
                      <Button
                        size='sm'
                        variant='outline'
                        onClick={() => setToRestore(row)}>
                        <ArchiveRestore className='h-4 w-4 mr-1' />
                        Restore
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {pages > 1 && (
            <div className='flex items-center justify-center gap-3 pt-4'>
              <Button
                variant='outline'
                size='sm'
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <span className='text-sm text-muted-foreground'>
                Page {page} of {pages}
              </span>
              <Button
                variant='outline'
                size='sm'
                disabled={page >= pages}
                onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        open={toRestore !== null}
        onOpenChange={(open) => {
          if (!open && !restoring) setToRestore(null);
        }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restore this order?</AlertDialogTitle>
            <AlertDialogDescription>
              {toRestore
                ? `${toRestore.customerName}'s order comes back to the Orders list with its original status, and its items are taken out of stock again.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={restoring}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={restoring}
              onClick={(e) => {
                e.preventDefault();
                restore();
              }}>
              {restoring ? "Restoring..." : "Restore"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
