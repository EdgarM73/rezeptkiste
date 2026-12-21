/**
 * Techie-Modus: Rezept als Baum-Tabelle – Zutaten links untereinander, jeder Schritt eine
 * Spalte weiter rechts und so hoch wie die Zutaten, die er zusammenführt.
 *
 * Die Struktur wird geraten, ohne KI: Welche Zutaten ein Schritt erwähnt, entscheidet,
 * welche Zwischenstände er verbindet. Schritte ohne erkannte Zutat arbeiten am zuletzt
 * bearbeiteten Teil weiter.
 */

export interface TechieCell {
	kind: 'ing' | 'step';
	/** Index in ingredients bzw. steps */
	index: number;
	colspan: number;
	rowspan: number;
}

export interface TechieTable {
	/** Schritte ohne Zutaten vor dem ersten Mischen (z. B. „Ofen vorheizen“) – als Kopfzeilen */
	head: number[];
	/** Zeilen mit ihren Zellen (von links nach rechts) */
	rows: TechieCell[][];
	/** Anzahl Spalten insgesamt (Zutaten + Schritte) */
	cols: number;
	/** Wie viele Zutaten einem Schritt zugeordnet werden konnten */
	matched: number;
}

type Node =
	| { kind: 'ing'; index: number; order: number }
	| { kind: 'step'; index: number; order: number; depth: number; children: Node[]; leaves: Set<number>; names: RegExp[] };

const STOP = new Set([
	'und', 'oder', 'mit', 'ohne', 'frisch', 'frische', 'frischer', 'gehackt', 'gehackte', 'fein', 'grob', 'etwas', 'prise',
	'nach', 'belieben', 'geschmack', 'zum', 'zur', 'für', 'der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einer',
	'groß', 'große', 'großer', 'klein', 'kleine', 'kleiner', 'weiß', 'weiße', 'weißer', 'rot', 'rote', 'roter', 'gemahlen',
	'gemahlener', 'gemahlene', 'getrocknet', 'getrocknete', 'tk', 'evtl'
]);

/** Schritte, die eine neue Zutat zum Bisherigen geben – auch wenn sie nach Vorbereitung klingen */
const JOIN = /(dazu|hinzu|unter|zugeb|zufüg|einrühr|einarbeit|einstreu|vermeng|vermisch|zusammen|darüber|darauf|masse|teig|mischung|alles|restlich)/i;

/** Vorbereitung einer neuen Zutat – beginnt einen eigenen Strang statt am Bisherigen weiterzuarbeiten */
const PREP = /(schäl|schneid|hack|würfel|wasch|putz|reib|raspel|halbier|viertel|zerklein|zerdrück|einweich|auftau|abtropf|abspül|entkern|aufschlag|schlagen|verquirl|verknet|sieben)/i;

/** Zwischenprodukt eines Schritts: „… zu Streuseln verkneten“, „… zu einem Teig verarbeiten“ */
const PRODUCT = /(?<![a-zäöüß])zu (?:einem |einer |einen )?(?:glatten |festen |weichen |lockeren )?([a-zäöüß]{4,})/gi;

const LETTER = 'a-zäöüß';

/** Suchmuster für eine Zutat: jedes „sprechende“ Wort, grob auf den Wortstamm gekürzt */
function patterns(item: string): RegExp[] {
	const words = item
		.toLowerCase()
		.replace(/^(ein|eine|einem|einer|einen)\s+/, '')
		.split(new RegExp(`[^${LETTER}]+`))
		.filter((w) => (w.length >= 3 || w === 'ei') && !STOP.has(w));
	return words.map((w) => {
		const stem = w.length > 4 ? w.replace(/(en|er|n|e|s)$/, '') : w;
		const tail = stem.length <= 3 ? '(?:er|e|n|en|s)?' : `[${LETTER}]*`;
		return new RegExp(`(?<![${LETTER}])${stem}${tail}(?![${LETTER}])`, 'i');
	});
}

function leavesOf(n: Node): Set<number> {
	return n.kind === 'ing' ? new Set([n.index]) : n.leaves;
}
function depthOf(n: Node) {
	return n.kind === 'ing' ? 0 : n.depth;
}

export function buildTechieTable(ingredients: { item: string }[], steps: { text: string }[]): TechieTable {
	const pats = ingredients.map((i) => patterns(i.item));
	const used = new Set<number>();
	let roots: Node[] = [];
	let last: Node | null = null;
	const head: number[] = [];
	let matched = 0;
	type StepNode = Extract<Node, { kind: 'step' }>;
	const parent = new Map<Node, StepNode>();
	/** Schritt, der eine Zutat direkt verarbeitet */
	const consumer = new Map<number, StepNode>();

	steps.forEach((step, si) => {
		const mentioned = pats.flatMap((ps, ii) => (ps.some((p) => p.test(step.text)) ? [ii] : []));
		const fresh = mentioned.filter((i) => !used.has(i));
		let touched = roots.filter(
			(r) => mentioned.some((i) => leavesOf(r).has(i)) || (r.kind === 'step' && r.names.some((p) => p.test(step.text)))
		);
		if (!touched.length && last && (!fresh.length || JOIN.test(step.text) || !PREP.test(step.text))) touched = [last];
		if (!touched.length && !fresh.length) {
			head.push(si);
			return;
		}
		if (fresh.length) matched++;
		const children: Node[] = [...touched, ...fresh.map((i): Node => ({ kind: 'ing', index: i, order: i }))];
		children.sort((a, b) => a.order - b.order);
		for (const i of fresh) used.add(i);
		const leaves = new Set(children.flatMap((c) => [...leavesOf(c)]));
		const names = [
			...touched.flatMap((t) => (t.kind === 'step' ? t.names : [])),
			...[...step.text.matchAll(PRODUCT)].flatMap((m) => (STOP.has(m[1].toLowerCase()) ? [] : patterns(m[1])))
		];
		const node: Node = {
			kind: 'step',
			names,
			index: si,
			order: Math.min(...leaves),
			depth: 1 + Math.max(...children.map(depthOf)),
			children,
			leaves
		};
		for (const c of children) {
			parent.set(c, node);
			if (c.kind === 'ing') consumer.set(c.index, node);
		}
		roots = [...roots.filter((r) => !touched.includes(r)), node];
		last = node;
	});

	// Nie erwähnte Zutaten: Zutatenlisten stehen meist in der Reihenfolge der Verwendung –
	// also zum Schritt, der den Vorgänger in der Liste verarbeitet (sonst den Nachfolger)
	const rest = ingredients.flatMap((_, i) => (used.has(i) ? [] : [i]));
	for (const i of rest) {
		let target: StepNode | undefined;
		for (let d = 1; d < ingredients.length && !target; d++) target = consumer.get(i - d) ?? consumer.get(i + d);
		if (!target) {
			roots.push({ kind: 'ing', index: i, order: i });
			continue;
		}
		target.children.push({ kind: 'ing', index: i, order: i });
		target.children.sort((a, b) => a.order - b.order);
		consumer.set(i, target);
		for (let n: StepNode | undefined = target; n; n = parent.get(n)) {
			n.leaves.add(i);
			n.order = Math.min(n.order, i);
		}
	}
	roots.sort((a, b) => a.order - b.order);

	const maxDepth = Math.max(0, ...roots.map(depthOf));
	const cols = maxDepth + 1;
	const rows: TechieCell[][] = [];

	// Tiefensuche: Zutaten bekommen der Reihe nach ihre Zeile, jede Zelle reicht bis vor ihren Elternschritt
	function place(n: Node, endCol: number): number {
		const startCol = depthOf(n);
		if (n.kind === 'ing') {
			rows.push([{ kind: 'ing', index: n.index, colspan: endCol - startCol + 1, rowspan: 1 }]);
			return rows.length - 1;
		}
		let first = -1;
		for (const c of n.children) {
			const row = place(c, startCol - 1);
			if (first < 0) first = row;
		}
		rows[first].push({ kind: 'step', index: n.index, colspan: endCol - startCol + 1, rowspan: n.leaves.size });
		return first;
	}
	for (const r of roots) place(r, maxDepth);

	return { head, rows, cols, matched };
}
