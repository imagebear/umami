import { DataColumn, DataTable, type DataTableProps, Icon, Text } from '@umami/react-zen';
import { type ReactNode, useMemo, useState } from 'react';
import { DateDistance } from '@/components/common/DateDistance';
import { LinkButton } from '@/components/common/LinkButton';
import { SortableLabel } from '@/components/common/SortableLabel';
import { useMessages, useNavigation, useWebsiteListChartsQuery } from '@/components/hooks';
import { SquarePen } from '@/components/icons';
import { decodePunycodeDomain } from '@/lib/format';
import { WebsiteSparkline } from './WebsiteSparkline';

export interface WebsitesTableProps extends DataTableProps {
  showActions?: boolean;
  renderLink?: (row: any) => ReactNode;
}

export function WebsitesTable({
  showActions,
  renderLink,
  data = [],
  ...props
}: WebsitesTableProps & { data?: any[] }) {
  const { t, labels } = useMessages();
  const { router, query, renderUrl, updateParams } = useNavigation();
  const [todaySortDirection, setTodaySortDirection] = useState<'asc' | 'desc'>('desc');
  const websiteIds = useMemo(() => data.map(row => row.id), [data]);
  const chartsQuery = useWebsiteListChartsQuery(websiteIds);
  const todayChartsQuery = useWebsiteListChartsQuery(websiteIds, { period: 'today' });
  const charts = chartsQuery.data?.data || {};
  const todayCharts = todayChartsQuery.data?.data || {};
  const isChartLoading = chartsQuery.isLoading && !chartsQuery.data;
  const isTodayLoading = todayChartsQuery.isLoading && !todayChartsQuery.data;
  const activeTodayDirection = query.orderBy ? null : todaySortDirection;

  const sortedData = useMemo(() => {
    if (!activeTodayDirection || !todayChartsQuery.data) {
      return data;
    }

    const factor = activeTodayDirection === 'desc' ? -1 : 1;

    return [...data].sort((a, b) => {
      const aVisitors = todayCharts[a.id]?.total ?? 0;
      const bVisitors = todayCharts[b.id]?.total ?? 0;
      return (aVisitors - bVisitors) * factor;
    });
  }, [data, activeTodayDirection, todayCharts, todayChartsQuery.data]);

  const handleSortToday = (direction: 'asc' | 'desc') => {
    setTodaySortDirection(direction);
    if (query.orderBy) {
      router.push(
        updateParams({
          orderBy: undefined,
          sortDescending: undefined,
        }),
      );
    }
  };

  return (
    <DataTable {...props} data={sortedData}>
      <DataColumn
        id="name"
        label={<SortableLabel label={t(labels.name)} sortKey="name" />}
        style={{ minWidth: 0 }}
      >
        {renderLink}
      </DataColumn>
      <DataColumn
        id="domain"
        label={<SortableLabel label={t(labels.domain)} sortKey="domain" />}
        style={{ minWidth: 0 }}
      >
        {(row: any) => (
          <Text
            truncate
            title={decodePunycodeDomain(row.domain) ?? undefined}
            style={{ maxWidth: '100%' }}
          >
            {decodePunycodeDomain(row.domain)}
          </Text>
        )}
      </DataColumn>
      <DataColumn
        id="visitorsToday"
        label={
          <SortableLabel
            label={`${t(labels.visitors)} (${t(labels.today)})`}
            sortKey="visitorsToday"
            defaultDirection="desc"
            direction={activeTodayDirection}
            onSort={handleSortToday}
          />
        }
        width="150px"
      >
        {(row: any) => {
          if (isTodayLoading) {
            return <Text color="muted">–</Text>;
          }

          const count = todayCharts[row.id]?.total ?? 0;

          return <Text style={{ fontVariantNumeric: 'tabular-nums' }}>{count.toLocaleString()}</Text>;
        }}
      </DataColumn>
      <DataColumn
        id="chart"
        label={<span style={{ whiteSpace: 'normal' }}>{`${t(labels.visitors)} (7d)`}</span>}
        style={{ minWidth: 0 }}
      >
        {(row: any) => {
          const chart = charts[row.id];

          return (
            <WebsiteSparkline
              values={chart?.values}
              total={chart?.total}
              isLoading={isChartLoading}
            />
          );
        }}
      </DataColumn>
      <DataColumn
        id="created"
        label={
          <SortableLabel label={t(labels.created)} sortKey="createdAt" defaultDirection="desc" />
        }
        width="180px"
      >
        {(row: any) => <DateDistance date={new Date(row.createdAt)} />}
      </DataColumn>
      {showActions && (
        <DataColumn id="action" label=" " align="end" width="48px">
          {(row: any) => {
            const websiteId = row.id;

            return (
              <LinkButton
                href={renderUrl(`/websites/${websiteId}/settings`)}
                variant="quiet"
                data-test="link-button-edit"
              >
                <Icon>
                  <SquarePen />
                </Icon>
              </LinkButton>
            );
          }}
        </DataColumn>
      )}
    </DataTable>
  );
}
