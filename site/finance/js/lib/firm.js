// The accounts of a company and the cash behind them.

/** Income statement: { sales, costs, depreciation, interest, tax (rate), dividends } → the lines below them */
export function income({ sales, costs, depreciation, interest, tax, dividends = 0 }) { const ebit = sales - costs - depreciation, ebt = ebit - interest, taxes = Math.max(0, ebt * tax), net = ebt - taxes; return { ebit, ebt, taxes, net, retained: net - dividends }; }
/**
 * Cash flow from assets in the two ways that must agree.
 *   s: the income statement's inputs; a, b: balance sheets { ca, fixed, cl, debt } at the start and the end; equity is what is left
 */
export function cashFlow(s, a, b) {
  const i = income(s), ocf = i.ebit + s.depreciation - i.taxes, spending = b.fixed - a.fixed + s.depreciation, nwc = (x) => x.ca - x.cl, dNwc = nwc(b) - nwc(a), assets = ocf - spending - dNwc;
  const equity = (x) => x.ca + x.fixed - x.cl - x.debt, creditors = s.interest - (b.debt - a.debt), issued = equity(b) - equity(a) - i.retained, owners = s.dividends - issued;
  return { ...i, ocf, spending, dNwc, assets, creditors, issued, owners, equity: [equity(a), equity(b)] };
}
/** Ratios of one year; x has the statement and the balance sheet's lines. */
export const ratios = (x) => ({
  current: x.current / x.short, quick: (x.current - x.stock) / x.short, cash: x.cash / x.short, debt: (x.short + x.long) / (x.current + x.fixed), cover: x.ebit / x.interest,
  receivables: x.sales / x.receivables, inventory: x.cogs / x.stock, turnover: x.sales / (x.current + x.fixed), margin: x.net / x.sales, roa: x.net / (x.current + x.fixed), roe: x.net / (x.current + x.fixed - x.short - x.long),
});
/**
 * Yearly cash flows of a project. p: { invest, years, price, units, variable, fixed, tax, nwc, salvage }
 * The machine is written off in equal parts to zero; working capital comes back in the last year; the sale of the machine is taxed.
 */
export function project(p) {
  const dep = p.invest / p.years, ebit = p.units * (p.price - p.variable) - p.fixed - dep, taxes = ebit * p.tax, ocf = ebit + dep - taxes, end = p.nwc + p.salvage * (1 - p.tax);
  return { dep, ebit, taxes, net: ebit - taxes, ocf, end, flows: [-p.invest - p.nwc, ...Array.from({ length: p.years }, (_, i) => ocf + (i === p.years - 1 ? end : 0))] };
}
/** OCF by the four roads that give the same number */
export const ocfWays = ({ sales, costs, dep, tax }) => { const ebit = sales - costs - dep, taxes = ebit * tax; return { full: ebit + dep - taxes, bottom: ebit - taxes + dep, top: sales - costs - taxes, shield: (sales - costs) * (1 - tax) + dep * tax }; };
