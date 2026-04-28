import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichAngebote } from '@/lib/enrich';
import type { EnrichedAngebote } from '@/types/enriched';
import type { Stammdaten } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { AngeboteDialog } from '@/components/dialogs/AngeboteDialog';
import { StammdatenDialog } from '@/components/dialogs/StammdatenDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StatCard } from '@/components/StatCard';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  IconAlertCircle, IconTool, IconRefresh, IconCheck,
  IconPlus, IconPencil, IconTrash, IconSearch,
  IconFileText, IconUsers, IconCalendar, IconBriefcase,
  IconChevronRight, IconX, IconBuilding, IconUser,
  IconFileDescription, IconNotes,
} from '@tabler/icons-react';

const APPGROUP_ID = '69f08da7e8159651d0172d05';
const REPAIR_ENDPOINT = '/claude/build/repair';

export default function DashboardOverview() {
  const {
    stammdaten, angebote,
    stammdatenMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedAngebote = enrichAngebote(angebote, { stammdatenMap });

  // --- State (ALL hooks before early returns) ---
  const [search, setSearch] = useState('');
  const [selectedAngebot, setSelectedAngebot] = useState<EnrichedAngebote | null>(null);
  const [angebotDialogOpen, setAngebotDialogOpen] = useState(false);
  const [editAngebot, setEditAngebot] = useState<EnrichedAngebote | null>(null);
  const [deleteAngebot, setDeleteAngebot] = useState<EnrichedAngebote | null>(null);
  const [stammdatenDialogOpen, setStammdatenDialogOpen] = useState(false);
  const [editStammdaten, setEditStammdaten] = useState<Stammdaten | null>(null);
  const [deleteStammdaten, setDeleteStammdaten] = useState<Stammdaten | null>(null);
  const [activeTab, setActiveTab] = useState<'angebote' | 'stammdaten'>('angebote');

  const filteredAngebote = useMemo(() => {
    const s = search.toLowerCase();
    if (!s) return enrichedAngebote;
    return enrichedAngebote.filter(a =>
      (a.fields.vorgangsnummer ?? '').toLowerCase().includes(s) ||
      (a.fields.kunde_bezeichnung ?? '').toLowerCase().includes(s) ||
      (a.stammdaten_refName ?? '').toLowerCase().includes(s) ||
      (a.fields.ansprechpartner_nachname ?? '').toLowerCase().includes(s) ||
      (a.fields.ansprechpartner_vorname ?? '').toLowerCase().includes(s)
    );
  }, [enrichedAngebote, search]);

  const filteredStammdaten = useMemo(() => {
    const s = search.toLowerCase();
    if (!s) return stammdaten;
    return stammdaten.filter(sd =>
      (sd.fields.bezeichnung ?? '').toLowerCase().includes(s) ||
      (sd.fields.kunden_csv ?? '').toLowerCase().includes(s) ||
      (sd.fields.artikel_csv ?? '').toLowerCase().includes(s)
    );
  }, [stammdaten, search]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const handleCreateAngebot = async (fields: Stammdaten['fields'] | EnrichedAngebote['fields'] | Record<string, unknown>) => {
    await LivingAppsService.createAngeboteEntry(fields as Parameters<typeof LivingAppsService.createAngeboteEntry>[0]);
    fetchAll();
  };

  const handleUpdateAngebot = async (fields: Stammdaten['fields'] | EnrichedAngebote['fields'] | Record<string, unknown>) => {
    if (!editAngebot) return;
    await LivingAppsService.updateAngeboteEntry(editAngebot.record_id, fields as Parameters<typeof LivingAppsService.updateAngeboteEntry>[1]);
    setEditAngebot(null);
    if (selectedAngebot?.record_id === editAngebot.record_id) setSelectedAngebot(null);
    fetchAll();
  };

  const handleDeleteAngebot = async () => {
    if (!deleteAngebot) return;
    await LivingAppsService.deleteAngeboteEntry(deleteAngebot.record_id);
    if (selectedAngebot?.record_id === deleteAngebot.record_id) setSelectedAngebot(null);
    setDeleteAngebot(null);
    fetchAll();
  };

  const handleCreateStammdaten = async (fields: Stammdaten['fields'] | EnrichedAngebote['fields'] | Record<string, unknown>) => {
    await LivingAppsService.createStammdatenEntry(fields as Parameters<typeof LivingAppsService.createStammdatenEntry>[0]);
    fetchAll();
  };

  const handleUpdateStammdaten = async (fields: Stammdaten['fields'] | EnrichedAngebote['fields'] | Record<string, unknown>) => {
    if (!editStammdaten) return;
    await LivingAppsService.updateStammdatenEntry(editStammdaten.record_id, fields as Parameters<typeof LivingAppsService.updateStammdatenEntry>[1]);
    setEditStammdaten(null);
    fetchAll();
  };

  const handleDeleteStammdaten = async () => {
    if (!deleteStammdaten) return;
    await LivingAppsService.deleteStammdatenEntry(deleteStammdaten.record_id);
    setDeleteStammdaten(null);
    fetchAll();
  };

  // KPI stats
  const today = new Date().toISOString().slice(0, 10);
  const thisMonth = today.slice(0, 7);
  const angeboteThisMonth = enrichedAngebote.filter(a => (a.fields.anfrage_datum ?? '').startsWith(thisMonth)).length;
  const kundenSet = new Set(enrichedAngebote.map(a => a.fields.kunde_kd_id).filter(Boolean));

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Angebote gesamt"
          value={String(angebote.length)}
          description="Alle Angebote"
          icon={<IconFileText size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Diesen Monat"
          value={String(angeboteThisMonth)}
          description="Neue Anfragen"
          icon={<IconCalendar size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Kunden"
          value={String(kundenSet.size)}
          description="Verschiedene Kunden"
          icon={<IconUsers size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Stammdaten"
          value={String(stammdaten.length)}
          description="Referenzdatensätze"
          icon={<IconBriefcase size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Tabs + Search + Add */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex rounded-xl overflow-hidden border border-border bg-muted/40 shrink-0">
          <button
            onClick={() => { setActiveTab('angebote'); setSelectedAngebot(null); setSearch(''); }}
            className={`px-4 py-2 text-sm font-medium transition-colors ${activeTab === 'angebote' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            Angebote
            <Badge variant="secondary" className="ml-2 text-xs">{angebote.length}</Badge>
          </button>
          <button
            onClick={() => { setActiveTab('stammdaten'); setSelectedAngebot(null); setSearch(''); }}
            className={`px-4 py-2 text-sm font-medium transition-colors ${activeTab === 'stammdaten' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            Stammdaten
            <Badge variant="secondary" className="ml-2 text-xs">{stammdaten.length}</Badge>
          </button>
        </div>
        <div className="relative flex-1 min-w-0">
          <IconSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
          <Input
            placeholder={activeTab === 'angebote' ? 'Angebote suchen...' : 'Stammdaten suchen...'}
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <IconX size={14} />
            </button>
          )}
        </div>
        <Button
          onClick={() => activeTab === 'angebote' ? setAngebotDialogOpen(true) : setStammdatenDialogOpen(true)}
          className="shrink-0"
          size="sm"
        >
          <IconPlus size={16} className="mr-1 shrink-0" />
          {activeTab === 'angebote' ? 'Neues Angebot' : 'Neuer Stammdatensatz'}
        </Button>
      </div>

      {/* Main Content: Master-Detail */}
      {activeTab === 'angebote' ? (
        <div className="flex gap-4 min-h-[480px]">
          {/* Angebote List */}
          <div className={`flex flex-col gap-2 overflow-y-auto ${selectedAngebot ? 'hidden lg:flex lg:w-80 xl:w-96 shrink-0' : 'flex-1'}`}>
            {filteredAngebote.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center gap-3 rounded-2xl border-2 border-dashed border-border">
                <IconFileText size={40} className="text-muted-foreground" stroke={1.5} />
                <div>
                  <p className="font-medium text-foreground">Keine Angebote gefunden</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {search ? 'Suche anpassen oder' : ''} Erstelle dein erstes Angebot.
                  </p>
                </div>
                {!search && (
                  <Button size="sm" onClick={() => setAngebotDialogOpen(true)}>
                    <IconPlus size={14} className="mr-1" /> Angebot erstellen
                  </Button>
                )}
              </div>
            ) : (
              filteredAngebote.map(a => (
                <AngebotCard
                  key={a.record_id}
                  angebot={a}
                  selected={selectedAngebot?.record_id === a.record_id}
                  onSelect={() => setSelectedAngebot(selectedAngebot?.record_id === a.record_id ? null : a)}
                  onEdit={() => { setEditAngebot(a); }}
                  onDelete={() => setDeleteAngebot(a)}
                />
              ))
            )}
          </div>

          {/* Detail Panel */}
          {selectedAngebot && (
            <div className="flex-1 min-w-0 rounded-2xl border border-border bg-card p-6 overflow-y-auto">
              <AngebotDetail
                angebot={selectedAngebot}
                stammdatenMap={stammdatenMap}
                onEdit={() => setEditAngebot(selectedAngebot)}
                onDelete={() => setDeleteAngebot(selectedAngebot)}
                onClose={() => setSelectedAngebot(null)}
              />
            </div>
          )}
        </div>
      ) : (
        /* Stammdaten Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStammdaten.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center py-16 text-center gap-3 rounded-2xl border-2 border-dashed border-border">
              <IconBriefcase size={40} className="text-muted-foreground" stroke={1.5} />
              <div>
                <p className="font-medium text-foreground">Keine Stammdaten gefunden</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {search ? 'Suche anpassen oder' : ''} Erstelle deinen ersten Stammdatensatz.
                </p>
              </div>
              {!search && (
                <Button size="sm" onClick={() => setStammdatenDialogOpen(true)}>
                  <IconPlus size={14} className="mr-1" /> Stammdaten erstellen
                </Button>
              )}
            </div>
          ) : (
            filteredStammdaten.map(sd => (
              <StammdatenCard
                key={sd.record_id}
                stammdaten={sd}
                angeboteCount={enrichedAngebote.filter(a => {
                  const url = a.fields.stammdaten_ref;
                  if (!url) return false;
                  return url.endsWith(sd.record_id);
                }).length}
                onEdit={() => setEditStammdaten(sd)}
                onDelete={() => setDeleteStammdaten(sd)}
              />
            ))
          )}
        </div>
      )}

      {/* Dialogs */}
      <AngeboteDialog
        open={angebotDialogOpen}
        onClose={() => setAngebotDialogOpen(false)}
        onSubmit={handleCreateAngebot}
        stammdatenList={stammdaten}
        enablePhotoScan={AI_PHOTO_SCAN['Angebote']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Angebote']}
      />

      {editAngebot && (
        <AngeboteDialog
          open={!!editAngebot}
          onClose={() => setEditAngebot(null)}
          onSubmit={handleUpdateAngebot}
          defaultValues={editAngebot.fields}
          stammdatenList={stammdaten}
          enablePhotoScan={AI_PHOTO_SCAN['Angebote']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Angebote']}
        />
      )}

      <StammdatenDialog
        open={stammdatenDialogOpen}
        onClose={() => setStammdatenDialogOpen(false)}
        onSubmit={handleCreateStammdaten}
        enablePhotoScan={AI_PHOTO_SCAN['Stammdaten']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Stammdaten']}
      />

      {editStammdaten && (
        <StammdatenDialog
          open={!!editStammdaten}
          onClose={() => setEditStammdaten(null)}
          onSubmit={handleUpdateStammdaten}
          defaultValues={editStammdaten.fields}
          enablePhotoScan={AI_PHOTO_SCAN['Stammdaten']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Stammdaten']}
        />
      )}

      <ConfirmDialog
        open={!!deleteAngebot}
        title="Angebot löschen"
        description={`Soll das Angebot "${deleteAngebot?.fields.vorgangsnummer ?? deleteAngebot?.fields.kunde_bezeichnung ?? 'Unbekannt'}" wirklich gelöscht werden?`}
        onConfirm={handleDeleteAngebot}
        onClose={() => setDeleteAngebot(null)}
      />

      <ConfirmDialog
        open={!!deleteStammdaten}
        title="Stammdaten löschen"
        description={`Soll der Stammdatensatz "${deleteStammdaten?.fields.bezeichnung ?? 'Unbekannt'}" wirklich gelöscht werden?`}
        onConfirm={handleDeleteStammdaten}
        onClose={() => setDeleteStammdaten(null)}
      />
    </div>
  );
}

// ---- Sub-components ----

function AngebotCard({
  angebot, selected, onSelect, onEdit, onDelete
}: {
  angebot: EnrichedAngebote;
  selected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      onClick={onSelect}
      className={`group rounded-2xl border cursor-pointer transition-all p-4 flex items-start gap-3 ${
        selected
          ? 'border-primary bg-primary/5 shadow-sm'
          : 'border-border bg-card hover:border-primary/40 hover:bg-muted/30'
      }`}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          {angebot.fields.vorgangsnummer && (
            <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full truncate max-w-[120px]">
              {angebot.fields.vorgangsnummer}
            </span>
          )}
          {angebot.fields.anfrage_datum && (
            <span className="text-xs text-muted-foreground">
              {formatDate(angebot.fields.anfrage_datum)}
            </span>
          )}
        </div>
        <p className="font-semibold text-sm mt-1 truncate">
          {angebot.fields.kunde_bezeichnung || '(Kein Kundenname)'}
        </p>
        {angebot.stammdaten_refName && (
          <p className="text-xs text-muted-foreground truncate mt-0.5">
            {angebot.stammdaten_refName}
          </p>
        )}
        {(angebot.fields.ansprechpartner_vorname || angebot.fields.ansprechpartner_nachname) && (
          <p className="text-xs text-muted-foreground truncate mt-0.5">
            {[angebot.fields.ansprechpartner_vorname, angebot.fields.ansprechpartner_nachname].filter(Boolean).join(' ')}
          </p>
        )}
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <button
          onClick={e => { e.stopPropagation(); onEdit(); }}
          className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          title="Bearbeiten"
        >
          <IconPencil size={14} className="shrink-0" />
        </button>
        <button
          onClick={e => { e.stopPropagation(); onDelete(); }}
          className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
          title="Löschen"
        >
          <IconTrash size={14} className="shrink-0" />
        </button>
        <IconChevronRight size={14} className={`text-muted-foreground transition-transform ${selected ? 'text-primary rotate-90' : ''}`} />
      </div>
    </div>
  );
}

function AngebotDetail({
  angebot, onEdit, onDelete, onClose
}: {
  angebot: EnrichedAngebote;
  stammdatenMap: Map<string, Stammdaten>;
  onEdit: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <h2 className="text-lg font-bold truncate">
            {angebot.fields.kunde_bezeichnung || '(Kein Kundenname)'}
          </h2>
          {angebot.fields.vorgangsnummer && (
            <p className="text-sm text-primary font-medium">{angebot.fields.vorgangsnummer}</p>
          )}
        </div>
        <div className="flex gap-2 shrink-0 flex-wrap">
          <Button size="sm" variant="outline" onClick={onEdit}>
            <IconPencil size={14} className="mr-1 shrink-0" /> Bearbeiten
          </Button>
          <Button size="sm" variant="destructive" onClick={onDelete}>
            <IconTrash size={14} className="mr-1 shrink-0" /> Löschen
          </Button>
          <Button size="sm" variant="ghost" onClick={onClose} className="lg:hidden">
            <IconX size={14} />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {angebot.fields.anfrage_datum && (
          <DetailField icon={<IconCalendar size={15} className="shrink-0 text-muted-foreground" />} label="Anfragedatum" value={formatDate(angebot.fields.anfrage_datum)} />
        )}
        {angebot.fields.kunde_kd_id && (
          <DetailField icon={<IconBuilding size={15} className="shrink-0 text-muted-foreground" />} label="Kunden-ID" value={angebot.fields.kunde_kd_id} />
        )}
        {(angebot.fields.ansprechpartner_vorname || angebot.fields.ansprechpartner_nachname) && (
          <DetailField
            icon={<IconUser size={15} className="shrink-0 text-muted-foreground" />}
            label="Ansprechpartner"
            value={[angebot.fields.ansprechpartner_vorname, angebot.fields.ansprechpartner_nachname].filter(Boolean).join(' ')}
          />
        )}
        {angebot.fields.ansprechpartner_kv_id && (
          <DetailField icon={<IconUser size={15} className="shrink-0 text-muted-foreground" />} label="Ansprechpartner-ID" value={angebot.fields.ansprechpartner_kv_id} />
        )}
        {angebot.stammdaten_refName && (
          <DetailField icon={<IconBriefcase size={15} className="shrink-0 text-muted-foreground" />} label="Stammdaten" value={angebot.stammdaten_refName} />
        )}
        {angebot.fields.anfrage_pdf && (
          <div className="sm:col-span-2">
            <DetailField
              icon={<IconFileDescription size={15} className="shrink-0 text-muted-foreground" />}
              label="Anfrage PDF"
              value={
                <a
                  href={angebot.fields.anfrage_pdf}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline text-sm truncate"
                >
                  Datei öffnen
                </a>
              }
            />
          </div>
        )}
      </div>

      {angebot.fields.ergebnis_json && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <IconFileDescription size={15} className="text-muted-foreground shrink-0" />
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Ergebnis-JSON</span>
          </div>
          <pre className="rounded-xl bg-muted/50 border border-border px-4 py-3 text-xs overflow-x-auto whitespace-pre-wrap break-words max-h-48">
            {angebot.fields.ergebnis_json}
          </pre>
        </div>
      )}

      {angebot.fields.notizen && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <IconNotes size={15} className="text-muted-foreground shrink-0" />
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Interne Notizen</span>
          </div>
          <p className="rounded-xl bg-muted/30 border border-border px-4 py-3 text-sm whitespace-pre-wrap">
            {angebot.fields.notizen}
          </p>
        </div>
      )}
    </div>
  );
}

function DetailField({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5">
        {icon}
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
      </div>
      <div className="text-sm font-medium pl-5 truncate">{value}</div>
    </div>
  );
}

function StammdatenCard({
  stammdaten, angeboteCount, onEdit, onDelete
}: {
  stammdaten: Stammdaten;
  angeboteCount: number;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 flex flex-col gap-3 hover:border-primary/40 transition-colors overflow-hidden">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-bold text-sm truncate">
            {stammdaten.fields.bezeichnung || '(Keine Bezeichnung)'}
          </p>
          {stammdaten.fields.stand_datum && (
            <p className="text-xs text-muted-foreground mt-0.5">
              Stand: {formatDate(stammdaten.fields.stand_datum)}
            </p>
          )}
        </div>
        <Badge variant="secondary" className="shrink-0 text-xs">
          {angeboteCount} Angebot{angeboteCount !== 1 ? 'e' : ''}
        </Badge>
      </div>

      {stammdaten.fields.kunden_csv && (
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5">
            <IconUsers size={13} className="text-muted-foreground shrink-0" />
            <span className="text-xs text-muted-foreground font-medium">Kunden</span>
          </div>
          <p className="text-xs text-foreground line-clamp-2 pl-5">{stammdaten.fields.kunden_csv}</p>
        </div>
      )}

      {stammdaten.fields.artikel_csv && (
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5">
            <IconFileText size={13} className="text-muted-foreground shrink-0" />
            <span className="text-xs text-muted-foreground font-medium">Artikel</span>
          </div>
          <p className="text-xs text-foreground line-clamp-2 pl-5">{stammdaten.fields.artikel_csv}</p>
        </div>
      )}

      {stammdaten.fields.bemerkung && (
        <p className="text-xs text-muted-foreground line-clamp-2 italic">{stammdaten.fields.bemerkung}</p>
      )}

      <div className="flex gap-2 mt-auto pt-1 border-t border-border flex-wrap">
        <Button size="sm" variant="outline" onClick={onEdit} className="flex-1 min-w-0">
          <IconPencil size={13} className="mr-1 shrink-0" /> Bearbeiten
        </Button>
        <Button size="sm" variant="ghost" onClick={onDelete} className="text-destructive hover:text-destructive hover:bg-destructive/10">
          <IconTrash size={13} className="shrink-0" />
        </Button>
      </div>
    </div>
  );
}

// ---- Error / Skeleton components ----

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <div className="flex gap-3">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-9 flex-1" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="space-y-2">
        {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) {
            setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          }
          if (content.startsWith('[DONE]')) {
            setRepairDone(true);
            setRepairing(false);
          }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) {
            setRepairFailed(true);
          }
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte laden Sie die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Reparatur läuft...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen. Bitte kontaktieren Sie den Support.</p>}
    </div>
  );
}
