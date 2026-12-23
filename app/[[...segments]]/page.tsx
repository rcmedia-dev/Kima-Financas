import { notFound } from "next/navigation";
import Home from "../finance-app";
import { isValidAppRouteSegments } from "@/lib/app-routes";

type AppPageProps = {
  params: Promise<{ segments?: string[] }>;
};

export default async function AppPage({ params }: AppPageProps) {
  const { segments = [] } = await params;
  if (!isValidAppRouteSegments(segments)) notFound();

  return <Home routeSegments={segments} />;
}
