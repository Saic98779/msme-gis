"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { searchMsme, updateMsme } from "@/lib/api/msme"
import { fetchDuplicateGroup, fetchDuplicateGroups } from "@/lib/api/duplicates"
import type { EnterpriseSearchRequest, MsmeUnit } from "@/lib/types"

export function useMsmeSearch(req: EnterpriseSearchRequest) {
  return useQuery({
    queryKey: ["enterprise-search", req],
    queryFn: () => searchMsme(req),
    placeholderData: (prev) => prev,
  })
}

export function useUpdateMsme() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (unit: MsmeUnit) => updateMsme(unit),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["enterprise-search"] })
    },
  })
}

export function useDuplicateGroups() {
  return useQuery({ queryKey: ["dup-groups"], queryFn: fetchDuplicateGroups })
}

export function useDuplicateGroup(id: string) {
  return useQuery({ queryKey: ["dup-group", id], queryFn: () => fetchDuplicateGroup(id), enabled: !!id })
}

/** Commit a merge: update the master record, then flag each loser isDuplicate=true. */
export function useCommitMerge() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ master, losers }: { master: MsmeUnit; losers: MsmeUnit[] }) => {
      await updateMsme(master)
      for (const l of losers) await updateMsme({ ...l, isDuplicate: true })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["enterprise-search"] })
      qc.invalidateQueries({ queryKey: ["dup-groups"] })
    },
  })
}
