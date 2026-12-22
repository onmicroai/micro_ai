"use client";

import { use } from "react";
import AppRuntimeView from "@/components/AppRuntimeView";

type PageParams = {
   params: Promise<{
      id: string;  // Next.js route parameters are strings
   }>;
};

export default function SurveyDisplay({ params }: PageParams) {
   const { id } = use(params);
   const hashId = id?.toString() || "";
   return <AppRuntimeView hashId={hashId} />;
}
