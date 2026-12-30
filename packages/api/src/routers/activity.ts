import { pub } from "../orpc";
import { activityFeedInputSchema, activityFeedOutputSchema } from "../schemas/activity";
import { documented, errorResponses, paramDescriptions } from "../schemas/common/documented";
import { fetchActivityPage } from "../services/activity/feed";
import { limitRead } from "../services/read-limit";

export const activityRouter = {
  feed: pub
    .route({
      method: "GET",
      path: "/activity",
      tags: ["Activity"],
      summary: "Recent transfers",
      description:
        "At most 60 calls a minute from one client, its network and user agent together, and 300 from one network. Over that the answer is 429, and `Retry-After` gives the seconds to wait. To follow new transfers, start at the newest page and stop at the first transfer you already have, instead of reading everything again.",
      spec: (operation) => paramDescriptions(errorResponses(400, 429)(operation)),
    })
    .input(activityFeedInputSchema)
    .output(documented(activityFeedOutputSchema))
    .handler(async ({ input, context }) => {
      await limitRead("activity", context);
      return fetchActivityPage(input);
    }),
};
