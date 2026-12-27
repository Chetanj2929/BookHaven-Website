from rest_framework.pagination import PageNumberPagination


class StandardResultsSetPagination(PageNumberPagination):
    """Pagination class allowing clients to override page size via ?page_size=."""
    page_size = 50
    page_size_query_param = 'page_size'
    max_page_size = 200
