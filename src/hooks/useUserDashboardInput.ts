import { useState, useEffect, useRef, useCallback } from 'react';
import { getLineNames, lineNameSortFunction } from '../utils/lines';
import {
  parseMonthParam,
  formatMonthParam,
  dayOfWeekToParam,
  paramToDayOfWeek,
  parseModesFromParams,
} from '../utils/queryParams';
import type { Line, LineJson } from '../@types/lines.types';
import { daysOfWeek, type DayOfWeek } from '../@types/metrics.types';

export { daysOfWeek, type DayOfWeek };
import LineJsonData from '../data/metro_line_metadata_current.json';
import LineDistances from '../data/line_distances.json';
import { dataDefaultEndDate } from '../utils/dataDateRange';

export interface UserDashboardInputState {
  startDate: Date;
  setStartDate: React.Dispatch<React.SetStateAction<Date>>;

  endDate: Date;
  setEndDate: React.Dispatch<React.SetStateAction<Date>>;

  dayOfWeek: DayOfWeek;
  setDayOfWeek: React.Dispatch<React.SetStateAction<DayOfWeek>>;

  lines: Line[];
  setLines: React.Dispatch<React.SetStateAction<Line[]>>;

  searchText: string;
  setSearchText: React.Dispatch<React.SetStateAction<string>>;

  modes: string[];
  setModes: React.Dispatch<React.SetStateAction<string[]>>;

  isAggregateVisible: boolean;
  toggleIsAggregateVisible: () => void;

  showContextLogs: boolean;
  toggleShowContextLogs: () => void;

  onToggleSelectLine: (line: Line) => void;
  clearSelections: () => void;
  selectAllListedLines: (ids: number[]) => void;
}


/**
 * Default starting values
 */
const DefaultStartDate: Date = new Date(2020, 6);
const DefaultEndDate: Date = dataDefaultEndDate;

const createLinesData = (selectedLineIds: number[]): Line[] => {
  return (LineJsonData as LineJson[])
    .map((line: LineJson) => {
      return {
        ...line,
        id: line.line,
        name: getLineNames(line.line).current,
        former: getLineNames(line.line).former,
        selected: selectedLineIds.includes(line.line),
        distanceMiles: (LineDistances as Record<string, number>)[String(line.line)],
      } as Line;
    })
    .sort(lineNameSortFunction);
};

type HistoryWriteMethod = 'pushState' | 'replaceState';

interface DashboardValues {
  startDate: Date;
  endDate: Date;
  dayOfWeek: DayOfWeek;
  searchText: string;
  modes: string[];
  selectedLineIds: number[];
  isAggregateVisible: boolean;
  showContextLogs: boolean;
}

const parseSelectedLineIds = (linesParameterValue: string | null): number[] => {
  if (!linesParameterValue) return [];
  return linesParameterValue.split(',').map(Number).filter((id) => !isNaN(id));
};

/**
 * The one place the URL is read. Both the first page load and browser back/forward
 * use it, so a restored view is parsed exactly like a freshly opened link.
 */
const parseDashboardQueryString = (
  queryStringToParse: string,
): DashboardValues => {
  const queryParameters = new URLSearchParams(queryStringToParse);
  const startParameterValue = queryParameters.get('start');
  const endParameterValue = queryParameters.get('end');
  const dayParameterValue = queryParameters.get('day');

  return {
    startDate: startParameterValue
      ? (parseMonthParam(startParameterValue) ?? DefaultStartDate)
      : DefaultStartDate,
    endDate: endParameterValue
      ? (parseMonthParam(endParameterValue) ?? DefaultEndDate)
      : DefaultEndDate,
    dayOfWeek: dayParameterValue
      ? ((paramToDayOfWeek[dayParameterValue] ?? daysOfWeek.Weekday) as DayOfWeek)
      : daysOfWeek.Weekday,
    searchText: queryParameters.get('q') ?? '',
    modes: parseModesFromParams(queryParameters),
    selectedLineIds: parseSelectedLineIds(queryParameters.get('lines')),
    isAggregateVisible: queryParameters.get('aggregate') === '1',
    showContextLogs: queryParameters.get('logs') === '1',
  };
};

/**
 * A push that would repeat the current URL is written as a replace instead. The URL
 * holds every dashboard value, so an identical URL is an identical view, and a
 * duplicate entry would make one Back press appear to do nothing.
 */
const writeQueryStringToHistory = (
  queryStringToWrite: string,
  requestedMethod: HistoryWriteMethod,
): void => {
  const isEntryRequested = requestedMethod === 'pushState';
  const isSameAsCurrentUrl = queryStringToWrite === window.location.search;

  if (isEntryRequested && !isSameAsCurrentUrl) {
    window.history.pushState(null, '', queryStringToWrite);
    return;
  }
  window.history.replaceState(null, '', queryStringToWrite);
};

/**
 * Contains selected user inputs like bus lines and starting date.
 * @returns
 */
const useUserDashboardInput = (): UserDashboardInputState => {
  const [initialDashboardValues] = useState<DashboardValues>(() =>
    parseDashboardQueryString(window.location.search),
  );

  const [startDate, setStartDate] = useState<Date>(initialDashboardValues.startDate);

  const [endDate, setEndDate] = useState<Date>(initialDashboardValues.endDate);

  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>(initialDashboardValues.dayOfWeek);

  const [searchText, setSearchText] = useState<string>(initialDashboardValues.searchText);

  const [modes, setModes] = useState<string[]>(initialDashboardValues.modes);

  const [lines, setLines] = useState<Line[]>(() =>
    createLinesData(initialDashboardValues.selectedLineIds),
  );

  const [isAggregateVisible, setIsAggregateVisible] = useState<boolean>(
    initialDashboardValues.isAggregateVisible,
  );

  const [showContextLogs, setShowContextLogs] = useState<boolean>(
    initialDashboardValues.showContextLogs,
  );

  // Every URL write replaces the current history entry unless a Line Selection
  // change asked for a new one. The sync effect resets this on every run, so a
  // request is used up by the render it caused and cannot linger. This relies on every
  // mutator that requests an entry always producing a new `lines` array.
  const nextHistoryWriteMethodRef = useRef<HistoryWriteMethod>('replaceState');

  // Called outside the setLines updater, which must stay pure (StrictMode runs it twice).
  const requestHistoryEntryForNextUrlWrite = useCallback((): void => {
    nextHistoryWriteMethodRef.current = 'pushState';
  }, []);

  // Sync state → URL query params
  useEffect(() => {
    const params = new URLSearchParams();

    params.set('start', formatMonthParam(startDate));
    params.set('end', formatMonthParam(endDate));
    params.set('day', dayOfWeekToParam[dayOfWeek]);

    const selectedIds = lines.filter((l) => l.selected).map((l) => l.id);
    if (selectedIds.length > 0) params.set('lines', selectedIds.join(','));

    if (searchText) params.set('q', searchText);
    if (!modes.includes('bus')) params.set('buses', '0');
    if (!modes.includes('train')) params.set('trains', '0');
    if (isAggregateVisible) params.set('aggregate', '1');
    if (showContextLogs) params.set('logs', '1');

    const requestedHistoryWriteMethod = nextHistoryWriteMethodRef.current;
    nextHistoryWriteMethodRef.current = 'replaceState';
    writeQueryStringToHistory(`?${params.toString()}`, requestedHistoryWriteMethod);
  }, [startDate, endDate, dayOfWeek, searchText, modes, lines, isAggregateVisible, showContextLogs]);

  // Back and forward change the URL without going through any setter, so read it
  // back into every value. A restore must never request a history entry: the sync
  // effect then rewrites the URL with replaceState, which keeps Back moving backwards.
  // The setters run in one native event handler, so React renders them as one batch
  // and no render mixes old and new values.
  useEffect(() => {
    const restoreDashboardValuesFromUrl = (): void => {
      nextHistoryWriteMethodRef.current = 'replaceState';
      const restoredDashboardValues = parseDashboardQueryString(window.location.search);

      setStartDate(restoredDashboardValues.startDate);
      setEndDate(restoredDashboardValues.endDate);
      setDayOfWeek(restoredDashboardValues.dayOfWeek);
      setSearchText(restoredDashboardValues.searchText);
      setModes(restoredDashboardValues.modes);
      setLines(createLinesData(restoredDashboardValues.selectedLineIds));
      setIsAggregateVisible(restoredDashboardValues.isAggregateVisible);
      setShowContextLogs(restoredDashboardValues.showContextLogs);
    };

    window.addEventListener('popstate', restoreDashboardValuesFromUrl);
    return () => window.removeEventListener('popstate', restoreDashboardValuesFromUrl);
  }, []);

  /**
   * Select every row the table is currently showing, on top of whatever is already
   * selected. The hook cannot re-derive which rows those are — the rule needs Line
   * Readouts, which live in App — so it takes the displayed ids instead.
   */
  const selectAllListedLines = (ids: number[]): void => {
    requestHistoryEntryForNextUrlWrite();
    const listed = new Set(ids);
    setLines((prevLines) =>
      prevLines.map((prevLine) => ({
        ...prevLine,
        selected: listed.has(prevLine.id) || prevLine.selected,
      })),
    );
  };

  const onToggleSelectLine = (line: Line): void => {
    requestHistoryEntryForNextUrlWrite();
    setLines((prevLines: Line[]) => {
      const updatedLines = [...prevLines];

      // Update checkbox value
      const updateIndex = updatedLines.findIndex(
        (updatedLine: Line) => updatedLine.id === line.id,
      );
      const updatedLine: Line = { ...prevLines[updateIndex] };
      updatedLine.selected = !updatedLine.selected;
      updatedLines[updateIndex] = updatedLine;

      return updatedLines;
    });
  };

  const clearSelections = (): void => {
    requestHistoryEntryForNextUrlWrite();
    setLines((prevLines: Line[]): Line[] => {
      return prevLines.map((prevLine) => {
        return { ...prevLine, selected: false } as Line;
      });
    });
  };

  const toggleIsAggregateVisible = (): void => {
    setIsAggregateVisible(
      (prevIsAggregateVisible: boolean) => !prevIsAggregateVisible,
    );
  };

  const toggleShowContextLogs = (): void => {
    setShowContextLogs((prevShowContextLogs: boolean) => !prevShowContextLogs);
  };

  return {
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    dayOfWeek,
    setDayOfWeek,
    lines,
    setLines,
    isAggregateVisible,
    toggleIsAggregateVisible,
    showContextLogs,
    toggleShowContextLogs,
    searchText,
    setSearchText,
    modes,
    setModes,
    onToggleSelectLine,
    clearSelections,
    selectAllListedLines,
  };
};

export default useUserDashboardInput;
