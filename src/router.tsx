import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { PageOpening } from "./components/page-opening";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    // Load a page's code when a button is touched, and never leave a blank screen while it opens.
    defaultPreload: "intent",
    defaultPendingComponent: PageOpening,
    defaultPendingMs: 300,
    defaultPendingMinMs: 300,
  });

  return router;
};
