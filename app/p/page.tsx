"use client";

/** /p?id=N — the address every product had before v1.67.0. One that has an
    address of its own now moves on to it; one that does not opens here. */
import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { productPath } from "@/lib/known";

import { ProductSkeleton, ProductView } from "./../product";

function ById() {
  const id = Number(useSearchParams().get("id"));
  const router = useRouter();
  const to = productPath(id), moved = !to.includes("?");
  useEffect(() => { if (moved) router.replace(to); }, [moved, router, to]);
  return moved ? <ProductSkeleton /> : <ProductView id={id} />;
}

export default function ProductPage() {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ById />
    </Suspense>
  );
}
