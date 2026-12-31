import { refuse } from "../lib/refuse";
import { unique } from "../lib/unique";
import { authed, optionalAuthed } from "../orpc";
import { addressInputSchema } from "../schemas/common/address";
import { compareInputSchema } from "../schemas/compare";
import { listSlugInputSchema } from "../schemas/list";
import {
  compareLists,
  fetchHeldSlugs,
  fetchListObjekts,
  findOwnProfileAddress,
} from "../services/compare";
import { linkedAddresses } from "../services/offer/core";

export const compareRouter = {
  compare: optionalAuthed.input(compareInputSchema).handler(({ input }) => compareLists(input)),

  /** The market's compare: live rather than `heldBy`'s cached count, so a purchase shows at once. */
  heldSlugs: authed
    .input(addressInputSchema)
    .handler(async ({ context: { session }, input: { address } }) => {
      const profile = await findOwnProfileAddress(address, session.user.id);

      if (!profile)
        refuse("NOT_FOUND", "compare_target_profile_not_found", "Target profile not found");

      return { slugs: [...(await fetchHeldSlugs([profile.address]))] };
    }),

  linkedHeldSlugs: authed.handler(async ({ context: { session } }) => {
    const me = session.user.id;
    const addresses = (await linkedAddresses([me])).get(me) ?? [];

    return { slugs: [...(await fetchHeldSlugs(addresses))] };
  }),

  /** The market's compare with one of the caller's own lists. */
  listSlugs: authed
    .input(listSlugInputSchema)
    .handler(async ({ context: { session }, input: { slug } }) => {
      const objekts = await fetchListObjekts(slug, session.user.id);

      if (!objekts) refuse("NOT_FOUND", "compare_target_list_not_found", "Target list not found");

      return { slugs: unique(objekts.map((objekt) => objekt.slug)) };
    }),
};
