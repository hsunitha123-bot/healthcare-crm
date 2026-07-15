import { useState } from "react"

export function usePagination(totalItems: number, initialPageSize = 20) {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(initialPageSize)
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(page, totalPages)
  return {
    page: safePage,
    setPage,
    pageSize,
    setPageSize,
    totalPages,
    offset: (safePage - 1) * pageSize,
  }
}
