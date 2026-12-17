"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, FolderTree, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { apiSend, errorMessage } from "@/lib/api/client";
import { keys, useAdminAction, useAreas, useCategories } from "@/lib/api/queries";
import { number } from "@/lib/format";
import { PageHeader } from "@/components/layout/shell";
import { Badge, Button, Card, Dialog, EmptyState, ErrorBox, Field, Input, Select, Skeleton, Table, Tabs, Td, Th } from "@/components/ui";
import type { Area, Category } from "@/lib/types";

const ICONS = ["smartphone", "laptop", "sofa", "shirt", "shopping-bag", "car", "cooking-pot", "book-open", "dumbbell", "baby", "wrench", "package", "tv", "gamepad", "music", "bike", "watch", "gift"];

type Kind = "categories" | "areas";
type Editing = { kind: Kind; item: Partial<Category & Area> } | null;

export default function CatalogPage() {
  const [tab, setTab] = useState<Kind>("categories");
  const categories = useCategories();
  const areas = useAreas();
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<{ kind: Kind; id: string; name: string } | null>(null);
  const invalidate = [keys.categories, keys.areas, ["listings"]] as const;
  const toggle = useAdminAction((input: { kind: Kind; id: string; isActive: boolean }) => apiSend("PATCH", `/admin/catalog/${input.kind}/${input.id}`, { isActive: input.isActive }), invalidate);
  const remove = useAdminAction((input: { kind: Kind; id: string }) => apiSend("DELETE", `/admin/catalog/${input.kind}/${input.id}`), invalidate);

  const query = tab === "categories" ? categories : areas;
  const rows = (query.data ?? []) as (Category | Area)[];

  async function setActive(kind: Kind, item: Category | Area) {
    try {
      await toggle.mutateAsync({ kind, id: item.id, isActive: !item.isActive });
      toast.success(`${item.name} is now ${item.isActive ? "hidden" : "visible"}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await remove.mutateAsync({ kind: deleting.kind, id: deleting.id });
      toast.success(`${deleting.name} deleted`);
      setDeleting(null);
    } catch (error) {
      toast.error(errorMessage(error));
      setDeleting(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Categories & areas"
        description="What sellers can choose when listing. Hide an entry to stop new listings using it; entries in use can't be deleted."
        actions={
          <Button icon={Plus} onClick={() => setEditing({ kind: tab, item: tab === "areas" ? { city: "Abakaliki", state: "Ebonyi" } : { icon: "package" } })}>
            {tab === "categories" ? "New category" : "New area"}
          </Button>
        }
      />
      <div className="mb-4">
        <Tabs
          items={[
            { value: "categories" as Kind, label: "Categories", count: categories.data?.length },
            { value: "areas" as Kind, label: "Areas", count: areas.data?.length },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>
      <Card>
        {query.isError ? (
          <div className="p-4">
            <ErrorBox message={errorMessage(query.error)} onRetry={() => query.refetch()} />
          </div>
        ) : query.isLoading ? (
          <div className="flex flex-col gap-2 p-4">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-10" />
            ))}
          </div>
        ) : !rows.length ? (
          <EmptyState icon={tab === "categories" ? FolderTree : MapPin} title="Nothing yet" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>{tab === "categories" ? "Slug / icon" : "City"}</Th>
                <Th className="text-right">Order</Th>
                <Th className="text-right">Live listings</Th>
                <Th className="text-right">All listings</Th>
                <Th>Visibility</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id} className={item.isActive ? "" : "bg-mist/60 text-ink-muted"}>
                  <Td className="font-semibold">{item.name}</Td>
                  <Td className="text-xs text-ink-muted">{"icon" in item ? `${item.slug} · ${item.icon}` : `${(item as Area).city}, ${(item as Area).state}`}</Td>
                  <Td className="text-right tabular">{item.sortOrder}</Td>
                  <Td className="text-right tabular">{number(item.liveListings)}</Td>
                  <Td className="text-right tabular">{number(item.totalListings)}</Td>
                  <Td>{item.isActive ? <Badge tone="success">Visible</Badge> : <Badge>Hidden</Badge>}</Td>
                  <Td>
                    <div className="flex justify-end gap-1">
                      <Button size="icon" variant="ghost" aria-label="Edit" title="Edit" onClick={() => setEditing({ kind: tab, item })}>
                        <Pencil />
                      </Button>
                      <Button size="icon" variant="ghost" aria-label={item.isActive ? "Hide" : "Show"} title={item.isActive ? "Hide" : "Show"} onClick={() => void setActive(tab, item)}>
                        {item.isActive ? <EyeOff /> : <Eye />}
                      </Button>
                      <Button size="icon" variant="ghost" aria-label="Delete" title={item.totalListings ? "In use: hide it instead" : "Delete"} disabled={item.totalListings > 0} onClick={() => setDeleting({ kind: tab, id: item.id, name: item.name })}>
                        <Trash2 />
                      </Button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      {editing ? <EditDialog editing={editing} onClose={() => setEditing(null)} /> : null}
      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        description="It has never been used by a listing, so it can be deleted for good."
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={remove.isPending} onClick={() => void confirmDelete()}>
              Delete
            </Button>
          </>
        }
      />
    </>
  );
}

function EditDialog({ editing, onClose }: { editing: NonNullable<Editing>; onClose: () => void }) {
  const { kind, item } = editing;
  const isNew = !item.id;
  const [name, setName] = useState(item.name ?? "");
  const [icon, setIcon] = useState(item.icon ?? "package");
  const [city, setCity] = useState(item.city ?? "Abakaliki");
  const [state, setState] = useState(item.state ?? "Ebonyi");
  const [order, setOrder] = useState(item.sortOrder !== undefined ? String(item.sortOrder) : "");
  const save = useAdminAction(
    (body: Record<string, unknown>) => (isNew ? apiSend("POST", `/admin/catalog/${kind}`, body) : apiSend("PATCH", `/admin/catalog/${kind}/${item.id}`, body)),
    [keys.categories, keys.areas],
  );

  async function submit() {
    const body: Record<string, unknown> = { name: name.trim(), ...(order !== "" ? { sortOrder: Number(order) } : {}) };
    if (kind === "categories") body.icon = icon;
    else Object.assign(body, { city: city.trim(), state: state.trim() });
    try {
      await save.mutateAsync(body);
      toast.success(isNew ? `${name} created` : `${name} saved`);
      onClose();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={`${isNew ? "New" : "Edit"} ${kind === "categories" ? "category" : "area"}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={save.isPending} disabled={name.trim().length < 2} onClick={() => void submit()}>
            Save
          </Button>
        </>
      }
    >
      <Field label="Name" htmlFor="cat-name">
        <Input id="cat-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={60} autoFocus />
      </Field>
      {kind === "categories" ? (
        <Field label="Icon" hint="Each app shows its own matching icon." htmlFor="cat-icon">
          <Select id="cat-icon" value={icon} onChange={(event) => setIcon(event.target.value)}>
            {ICONS.map((entry) => (
              <option key={entry} value={entry}>
                {entry}
              </option>
            ))}
          </Select>
        </Field>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Field label="City" htmlFor="area-city">
            <Input id="area-city" value={city} onChange={(event) => setCity(event.target.value)} />
          </Field>
          <Field label="State" htmlFor="area-state">
            <Input id="area-state" value={state} onChange={(event) => setState(event.target.value)} />
          </Field>
        </div>
      )}
      <Field label="Sort order" hint="Lower numbers appear first. Leave empty to add at the end." htmlFor="cat-order">
        <Input id="cat-order" type="number" min={0} max={1000} value={order} onChange={(event) => setOrder(event.target.value)} />
      </Field>
    </Dialog>
  );
}
