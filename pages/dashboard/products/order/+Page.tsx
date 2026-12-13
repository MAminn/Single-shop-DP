import { useEffect, useState } from "react";
import { toast } from "sonner";
import { GripVertical, Loader2, EyeOff } from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Link } from "#root/components/utils/Link";
import { Button } from "#root/components/ui/button";
import { Badge } from "#root/components/ui/badge";
import { Card, CardContent } from "#root/components/ui/card";
import { trpc } from "#root/shared/trpc/client";

type Row = {
  id: string;
  name: string;
  hidden: boolean;
  stock: number;
  imageUrl: string | null;
};

function ProductRow({ row, position }: { row: Row; position: number }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: row.id });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : 1,
      }}
      className='flex items-center gap-3 rounded-lg border bg-background p-2 pr-3'>
      <button
        type='button'
        aria-label={`Drag ${row.name}`}
        className='touch-none cursor-grab rounded p-2 text-muted-foreground hover:bg-muted active:cursor-grabbing'
        {...attributes}
        {...listeners}>
        <GripVertical className='h-5 w-5' />
      </button>
      <span className='w-7 text-center text-sm tabular-nums text-muted-foreground'>
        {position}
      </span>
      {row.imageUrl ? (
        <img
          src={`/uploads/${row.imageUrl}`}
          alt=''
          className='h-12 w-12 rounded-md object-cover bg-muted'
        />
      ) : (
        <div className='h-12 w-12 rounded-md bg-muted' />
      )}
      <span className='min-w-0 flex-1 truncate font-medium'>{row.name}</span>
      {row.hidden && (
        <Badge variant='outline' className='gap-1'>
          <EyeOff className='h-3 w-3' /> Hidden
        </Badge>
      )}
      {row.stock === 0 && <Badge variant='destructive'>Out of stock</Badge>}
    </div>
  );
}

export function Page() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await trpc.product.listForOrdering.query();
        if (res.success) setRows(res.result as Row[]);
        else toast.error("Failed to load products");
      } catch {
        toast.error("Failed to load products");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setRows((current) => {
      const from = current.findIndex((r) => r.id === active.id);
      const to = current.findIndex((r) => r.id === over.id);
      return from < 0 || to < 0 ? current : arrayMove(current, from, to);
    });
    setDirty(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      const res = await trpc.product.reorder.mutate({ ids: rows.map((r) => r.id) });
      if (res.success) {
        toast.success("Order saved");
        setDirty(false);
      } else {
        toast.error(res.error || "Could not save the order");
      }
    } catch {
      toast.error("Could not save the order");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className='p-6 space-y-6 max-w-3xl'>
      <div className='flex items-start justify-between gap-3 flex-wrap'>
        <div>
          <h1 className='text-2xl font-bold tracking-tight'>Product order</h1>
          <p className='text-muted-foreground'>
            Drag products up or down. The shop and the homepage show them in
            this order, first to last.
          </p>
        </div>
        <div className='flex gap-2'>
          <Button variant='outline' asChild>
            <Link href='/dashboard/products'>Back to products</Link>
          </Button>
          <Button variant='primary' onClick={save} disabled={!dirty || saving}>
            {saving ? (
              <>
                <Loader2 className='mr-2 h-4 w-4 animate-spin' /> Saving...
              </>
            ) : (
              "Save order"
            )}
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className='p-3'>
          {loading ? (
            <div className='flex justify-center py-10'>
              <Loader2 className='h-5 w-5 animate-spin text-muted-foreground' />
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={onDragEnd}>
              <SortableContext
                items={rows.map((r) => r.id)}
                strategy={verticalListSortingStrategy}>
                <div className='space-y-2'>
                  {rows.map((row, index) => (
                    <ProductRow key={row.id} row={row} position={index + 1} />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
