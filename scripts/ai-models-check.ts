/* npm run ai:models-check: porovná nastavený model a tabuľku životného cyklu s oficiálnym katalógom /v1/models.
   Negeneruje text (žiadny platený volanie), nevypisuje kľúč ani telo odpovede. Ukončí sa kódom 2, ak chýba kľúč. */
import { MODEL_LIFECYCLE, modelStatus, replacementFor } from '../server/providers/lifecycle';

const CATALOG_URL = 'https://api.mistral.ai/v1/models';

async function main(): Promise<number> {
  const key = process.env.MISTRAL_API_KEY ?? '';
  if (!key) {
    console.log('CHÝBA KĽÚČ: MISTRAL_API_KEY nie je nastavený. Nič sa neoverilo.');
    return 2;
  }
  const configured = process.env.MISTRAL_MODEL?.trim() || 'mistral-large-latest';
  let ids: string[];
  try {
    const response = await fetch(CATALOG_URL, { headers: { Authorization: 'Bearer ' + key } });
    if (!response.ok) {
      console.log(`katalóg: HTTP ${response.status} (telo sa nevypisuje)`);
      return 1;
    }
    const body = (await response.json()) as { data?: Array<{ id?: unknown; aliases?: unknown }> };
    ids = (body.data ?? []).flatMap(entry => {
      const aliases = Array.isArray(entry.aliases) ? entry.aliases.filter((a): a is string => typeof a === 'string') : [];
      return [typeof entry.id === 'string' ? entry.id : '', ...aliases];
    });
  } catch (error) {
    console.log(`katalóg: chyba ${(error as Error).name} (detaily sa nevypisujú)`);
    return 1;
  }
  const today = new Date();
  const present = (model: string) => ids.includes(model);
  console.log(`katalóg: ${ids.length} identifikátorov`);
  console.log(`nastavený model: ${configured}`);
  console.log(`  stav podľa tabuľky: ${modelStatus(configured, today)}`);
  console.log(`  v katalógu: ${present(configured)}`);
  const effective = replacementFor(configured, today);
  if (effective !== configured) console.log(`  použije sa náhrada: ${effective} (v katalógu: ${present(effective)})`);
  console.log('tabuľka životného cyklu:');
  for (const entry of MODEL_LIFECYCLE) {
    console.log(`  ${entry.model}: stav=${modelStatus(entry.model, today)} vypnutie=${entry.retiresOn} overené=${entry.verified} v katalógu=${present(entry.model)} náhrada=${entry.replacement}`);
  }
  return present(effective) ? 0 : 1;
}

main().then(code => process.exit(code));
