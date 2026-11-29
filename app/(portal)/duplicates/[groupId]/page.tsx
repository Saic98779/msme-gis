"use client"

import { use } from "react"
import Link from "next/link"
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { MergeWorkspace } from "@/components/merge/merge-workspace"
import { useDuplicateGroup } from "@/hooks/use-msme"

export default function MergePage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = use(params)
  const { data, isLoading, isError } = useDuplicateGroup(groupId)

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading duplicate group…
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
        <AlertCircle className="size-6 text-destructive" />
        <p>Duplicate group not found.</p>
        <Button asChild variant="outline" size="sm">
          <Link href="/duplicates">
            <ArrowLeft className="size-4" /> Back to duplicates
          </Link>
        </Button>
      </div>
    )
  }

  return <MergeWorkspace group={data} />
}
