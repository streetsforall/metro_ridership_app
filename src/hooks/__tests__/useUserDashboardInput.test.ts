import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import useUserDashboardInput, { daysOfWeek } from '../useUserDashboardInput';
import { dataDefaultEndDate } from '../../utils/dataDateRange';
import { formatMonthParam } from '../../utils/queryParams';

// Reset URL and replaceState spy before each test
beforeEach(() => {
  window.history.replaceState({}, '', '/');
  vi.restoreAllMocks();
});

describe('default state (no URL params)', () => {
  it('uses default start date', () => {
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.startDate).toEqual(new Date(2020, 6));
  });

  it('uses default end date derived from the latest data', () => {
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.endDate).toEqual(dataDefaultEndDate);
  });

  it('uses weekday as default day of week', () => {
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.dayOfWeek).toBe(daysOfWeek.Weekday);
  });

  it('uses empty string as default search text', () => {
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.searchText).toBe('');
  });

  it('enables both modes by default', () => {
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.modes).toEqual(['bus', 'train']);
  });

  it('has no lines selected by default', () => {
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.lines.every((l) => !l.selected)).toBe(true);
  });
});

describe('initial state from URL params', () => {
  it('reads start date from URL', () => {
    window.history.replaceState({}, '', '?start=2022-03');
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.startDate).toEqual(new Date(2022, 2));
  });

  it('reads end date from URL', () => {
    window.history.replaceState({}, '', '?end=2024-11');
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.endDate).toEqual(new Date(2024, 10));
  });

  it('reads saturday day-of-week from URL', () => {
    window.history.replaceState({}, '', '?day=sat');
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.dayOfWeek).toBe(daysOfWeek.Saturday);
  });

  it('reads sunday day-of-week from URL', () => {
    window.history.replaceState({}, '', '?day=sun');
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.dayOfWeek).toBe(daysOfWeek.Sunday);
  });

  it('reads search text from URL', () => {
    window.history.replaceState({}, '', '?q=blue');
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.searchText).toBe('blue');
  });

  it('disables bus mode when buses=0', () => {
    window.history.replaceState({}, '', '?buses=0');
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.modes).toEqual(['train']);
  });

  it('disables train mode when trains=0', () => {
    window.history.replaceState({}, '', '?trains=0');
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.modes).toEqual(['bus']);
  });

  it('falls back to default start date for an invalid start param', () => {
    window.history.replaceState({}, '', '?start=invalid');
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.startDate).toEqual(new Date(2020, 6));
  });

  it('falls back to weekday for an unknown day param', () => {
    window.history.replaceState({}, '', '?day=xyz');
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.dayOfWeek).toBe(daysOfWeek.Weekday);
  });

  it('sets isAggregateVisible to true when aggregate=1 in URL', () => {
    window.history.replaceState({}, '', '?aggregate=1');
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.isAggregateVisible).toBe(true);
  });

  it('sets isAggregateVisible to false when aggregate param is absent', () => {
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.isAggregateVisible).toBe(false);
  });

  it('sets isAggregateVisible to false when aggregate param is not 1', () => {
    window.history.replaceState({}, '', '?aggregate=0');
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.isAggregateVisible).toBe(false);
  });

  it('sets showContextLogs to true when logs=1 in URL', () => {
    window.history.replaceState({}, '', '?logs=1');
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.showContextLogs).toBe(true);
  });

  it('sets showContextLogs to false when logs param is absent', () => {
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.showContextLogs).toBe(false);
  });

  it('sets showContextLogs to false when logs param is not 1', () => {
    window.history.replaceState({}, '', '?logs=0');
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.showContextLogs).toBe(false);
  });
});

describe('modes → mode filter state', () => {
  /**
   * These asserted on `Line.visible` until the write-back went. The mode clause now
   * lives in `listedReadouts`, which is tested in `src/utils/lines.test.ts`; what is
   * left here is the hook's own half — the URL contract onto `modes`.
   */
  it('switches bus off when buses=0 is in URL', () => {
    window.history.replaceState({}, '', '?buses=0');
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.modes).not.toContain('bus');
  });

  it('leaves train on when only buses=0', () => {
    window.history.replaceState({}, '', '?buses=0');
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.modes).toContain('train');
  });

  it('switches train off when trains=0 is in URL', () => {
    window.history.replaceState({}, '', '?trains=0');
    const { result } = renderHook(() => useUserDashboardInput());
    expect(result.current.modes).not.toContain('train');
  });

  it('updates the mode filter when modes state changes', () => {
    const { result } = renderHook(() => useUserDashboardInput());

    act(() => {
      result.current.setModes(['train']);
    });

    expect(result.current.modes).not.toContain('bus');
    expect(result.current.modes).toContain('train');
  });
});

describe('URL sync', () => {
  it('writes default params to URL on mount', () => {
    renderHook(() => useUserDashboardInput());
    expect(window.location.search).toContain('start=2020-07');
    expect(window.location.search).toContain(
      `end=${formatMonthParam(dataDefaultEndDate)}`,
    );
    expect(window.location.search).toContain('day=wkday');
  });

  it('updates URL when start date changes', () => {
    const { result } = renderHook(() => useUserDashboardInput());

    act(() => {
      result.current.setStartDate(new Date(2021, 0));
    });

    expect(window.location.search).toContain('start=2021-01');
  });

  it('updates URL when end date changes', () => {
    const { result } = renderHook(() => useUserDashboardInput());

    act(() => {
      result.current.setEndDate(new Date(2024, 5));
    });

    expect(window.location.search).toContain('end=2024-06');
  });

  it('updates URL when day of week changes to saturday', () => {
    const { result } = renderHook(() => useUserDashboardInput());

    act(() => {
      result.current.setDayOfWeek(daysOfWeek.Saturday);
    });

    expect(window.location.search).toContain('day=sat');
  });

  it('adds q param when search text is set', () => {
    const { result } = renderHook(() => useUserDashboardInput());

    act(() => {
      result.current.setSearchText('silver');
    });

    expect(window.location.search).toContain('q=silver');
  });

  it('omits q param when search text is empty', () => {
    renderHook(() => useUserDashboardInput());
    expect(window.location.search).not.toContain('q=');
  });

  it('adds buses=0 param when bus mode is disabled', () => {
    const { result } = renderHook(() => useUserDashboardInput());

    act(() => {
      result.current.setModes(['train']);
    });

    expect(window.location.search).toContain('buses=0');
    expect(window.location.search).not.toContain('trains=0');
  });

  it('adds trains=0 param when train mode is disabled', () => {
    const { result } = renderHook(() => useUserDashboardInput());

    act(() => {
      result.current.setModes(['bus']);
    });

    expect(window.location.search).toContain('trains=0');
    expect(window.location.search).not.toContain('buses=0');
  });

  it('omits buses/trains params when both modes are enabled', () => {
    renderHook(() => useUserDashboardInput());
    expect(window.location.search).not.toContain('buses=');
    expect(window.location.search).not.toContain('trains=');
  });

  it('adds aggregate=1 to URL when toggleIsAggregateVisible is called', () => {
    const { result } = renderHook(() => useUserDashboardInput());

    act(() => {
      result.current.toggleIsAggregateVisible();
    });

    expect(window.location.search).toContain('aggregate=1');
  });

  it('removes aggregate param from URL when toggled off', () => {
    window.history.replaceState({}, '', '?aggregate=1');
    const { result } = renderHook(() => useUserDashboardInput());

    act(() => {
      result.current.toggleIsAggregateVisible();
    });

    expect(window.location.search).not.toContain('aggregate=');
  });

  it('omits aggregate param when isAggregateVisible is false by default', () => {
    renderHook(() => useUserDashboardInput());
    expect(window.location.search).not.toContain('aggregate=');
  });

  it('adds logs=1 to URL when toggleShowContextLogs is called', () => {
    const { result } = renderHook(() => useUserDashboardInput());

    act(() => {
      result.current.toggleShowContextLogs();
    });

    expect(window.location.search).toContain('logs=1');
  });

  it('removes logs param from URL when toggled off', () => {
    window.history.replaceState({}, '', '?logs=1');
    const { result } = renderHook(() => useUserDashboardInput());

    act(() => {
      result.current.toggleShowContextLogs();
    });

    expect(window.location.search).not.toContain('logs=');
  });

  it('omits logs param when showContextLogs is false by default', () => {
    renderHook(() => useUserDashboardInput());
    expect(window.location.search).not.toContain('logs=');
  });
});

describe('line initialisation', () => {
  it('stamps distanceMiles onto lines that have GeoJSON data', () => {
    const { result } = renderHook(() => useUserDashboardInput());
    const aLine = result.current.lines.find((l) => l.id === 801);
    expect(aLine?.distanceMiles).toBeGreaterThan(0);
  });
});

describe('selectAllListedLines', () => {
  it('selects a listed line', () => {
    // Was `selectAllVisibleLines selects a zero-change line too`: the hook no longer
    // re-derives which rows are listed, so the ids are passed in. That a zero-change
    // line is among them is `listedReadouts`' assertion now.
    const { result } = renderHook(() => useUserDashboardInput());

    act(() => {
      result.current.selectAllListedLines([801]);
    });

    expect(result.current.lines.find((l) => l.id === 801)?.selected).toBe(true);
  });

  it('leaves a line that was not listed unselected', () => {
    const { result } = renderHook(() => useUserDashboardInput());

    act(() => {
      result.current.selectAllListedLines([801]);
    });

    expect(result.current.lines.find((l) => l.id === 802)?.selected).toBe(false);
  });

  it('keeps an already-selected line selected when it is not listed', () => {
    window.history.replaceState({}, '', '?lines=802');
    const { result } = renderHook(() => useUserDashboardInput());

    act(() => {
      result.current.selectAllListedLines([801]);
    });

    expect(result.current.lines.find((l) => l.id === 802)?.selected).toBe(true);
  });
});

type DashboardHookState = ReturnType<typeof useUserDashboardInput>;
type DashboardHookResult = { current: DashboardHookState };

const queryStringWithEveryValueChanged =
  '?start=2021-03&end=2023-09&day=sun&lines=802,803&q=silver&buses=0&aggregate=1&logs=1';

const spyOnHistoryWrites = () => ({
  pushStateSpy: vi.spyOn(window.history, 'pushState'),
  replaceStateSpy: vi.spyOn(window.history, 'replaceState'),
});

// Stands in for Back and Forward: the browser has already changed the URL when it fires popstate.
// This helper writes with replaceState, so restore tests must not count replaceState calls.
const moveBrowserToQueryString = (queryString: string): void => {
  act(() => {
    window.history.replaceState({}, '', queryString);
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
};

const selectedLineIdsOf = (lines: DashboardHookState['lines']): number[] =>
  lines
    .filter((line) => line.selected)
    .map((line) => line.id)
    .sort((firstId, secondId) => firstId - secondId);

const toggleLineById = (hookResult: DashboardHookResult, lineId: number): void => {
  const lineToToggle = hookResult.current.lines.find((line) => line.id === lineId);
  if (!lineToToggle) throw new Error(`Line ${lineId} is missing from the test data`);

  act(() => {
    hookResult.current.onToggleSelectLine(lineToToggle);
  });
};

const readEveryDashboardValue = (dashboardState: DashboardHookState) => ({
  startDate: dashboardState.startDate,
  endDate: dashboardState.endDate,
  dayOfWeek: dashboardState.dayOfWeek,
  searchText: dashboardState.searchText,
  modes: dashboardState.modes,
  selectedLineIds: selectedLineIdsOf(dashboardState.lines),
  isAggregateVisible: dashboardState.isAggregateVisible,
  showContextLogs: dashboardState.showContextLogs,
});

describe('history entries', () => {
  it('creates a history entry when a line is selected', () => {
    const { result } = renderHook(() => useUserDashboardInput());
    const { pushStateSpy, replaceStateSpy } = spyOnHistoryWrites();

    toggleLineById(result, 801);

    expect(pushStateSpy).toHaveBeenCalledTimes(1);
    expect(replaceStateSpy).not.toHaveBeenCalled();
  });

  it('creates a history entry when a line is deselected', () => {
    window.history.replaceState({}, '', '?lines=801');
    const { result } = renderHook(() => useUserDashboardInput());
    const { pushStateSpy, replaceStateSpy } = spyOnHistoryWrites();

    toggleLineById(result, 801);

    expect(pushStateSpy).toHaveBeenCalledTimes(1);
    expect(replaceStateSpy).not.toHaveBeenCalled();
  });

  it('creates a single history entry when every listed line is selected at once', () => {
    const { result } = renderHook(() => useUserDashboardInput());
    const { pushStateSpy } = spyOnHistoryWrites();

    act(() => {
      result.current.selectAllListedLines([801, 802, 803]);
    });

    expect(selectedLineIdsOf(result.current.lines)).toEqual([801, 802, 803]);
    expect(pushStateSpy).toHaveBeenCalledTimes(1);
  });

  it('creates a history entry when the line selection is cleared', () => {
    window.history.replaceState({}, '', '?lines=801,802');
    const { result } = renderHook(() => useUserDashboardInput());
    const { pushStateSpy } = spyOnHistoryWrites();

    act(() => {
      result.current.clearSelections();
    });

    expect(selectedLineIdsOf(result.current.lines)).toEqual([]);
    expect(pushStateSpy).toHaveBeenCalledTimes(1);
  });

  it('writes the new line selection into the address bar when it creates an entry', () => {
    const { result } = renderHook(() => useUserDashboardInput());

    toggleLineById(result, 801);

    expect(window.location.search).toContain('lines=801');
  });

  // Every value differs from its default, otherwise React skips the render and nothing is written.
  it.each([
    {
      changeName: 'the start month',
      applyChange: (dashboardState: DashboardHookState) =>
        dashboardState.setStartDate(new Date(2021, 0)),
    },
    {
      changeName: 'the end month',
      applyChange: (dashboardState: DashboardHookState) =>
        dashboardState.setEndDate(new Date(2024, 5)),
    },
    {
      changeName: 'the day of week',
      applyChange: (dashboardState: DashboardHookState) =>
        dashboardState.setDayOfWeek(daysOfWeek.Saturday),
    },
    {
      changeName: 'the search text',
      applyChange: (dashboardState: DashboardHookState) =>
        dashboardState.setSearchText('silver'),
    },
    {
      changeName: 'the modes',
      applyChange: (dashboardState: DashboardHookState) =>
        dashboardState.setModes(['train']),
    },
    {
      changeName: 'the aggregate series',
      applyChange: (dashboardState: DashboardHookState) =>
        dashboardState.toggleIsAggregateVisible(),
    },
    {
      changeName: 'the context log',
      applyChange: (dashboardState: DashboardHookState) =>
        dashboardState.toggleShowContextLogs(),
    },
  ])('creates no history entry when $changeName changes', ({ applyChange }) => {
    const { result } = renderHook(() => useUserDashboardInput());
    const { pushStateSpy, replaceStateSpy } = spyOnHistoryWrites();

    act(() => {
      applyChange(result.current);
    });

    expect(pushStateSpy).not.toHaveBeenCalled();
    expect(replaceStateSpy).toHaveBeenCalled();
  });

  it('goes back to silent updates after a line selection entry', () => {
    const { result } = renderHook(() => useUserDashboardInput());
    const { pushStateSpy, replaceStateSpy } = spyOnHistoryWrites();

    toggleLineById(result, 801);
    pushStateSpy.mockClear();
    replaceStateSpy.mockClear();

    act(() => {
      result.current.setSearchText('x');
    });

    expect(pushStateSpy).not.toHaveBeenCalled();
    expect(replaceStateSpy).toHaveBeenCalledTimes(1);
  });

  it('writes the first URL on load without creating a history entry', () => {
    const { pushStateSpy, replaceStateSpy } = spyOnHistoryWrites();

    renderHook(() => useUserDashboardInput());

    expect(pushStateSpy).not.toHaveBeenCalled();
    expect(replaceStateSpy).toHaveBeenCalled();
  });

  it('creates no history entry when clearing an empty selection', () => {
    const { result } = renderHook(() => useUserDashboardInput());
    const { pushStateSpy } = spyOnHistoryWrites();

    act(() => {
      result.current.clearSelections();
    });

    expect(pushStateSpy).not.toHaveBeenCalled();
  });

  it('creates no history entry when selecting all listed lines that are already selected', () => {
    window.history.replaceState({}, '', '?lines=801,802');
    const { result } = renderHook(() => useUserDashboardInput());
    const { pushStateSpy } = spyOnHistoryWrites();

    act(() => {
      result.current.selectAllListedLines([801, 802]);
    });

    expect(pushStateSpy).not.toHaveBeenCalled();
  });
});

describe('restoring from browser navigation', () => {
  const restoredValueCases = [
    {
      valueName: 'start month',
      initialQueryString: '?start=2021-01',
      restoredQueryString: '?start=2022-03',
      readValue: (dashboardState: DashboardHookState) => dashboardState.startDate,
      restoredValue: new Date(2022, 2),
      defaultValue: new Date(2020, 6),
    },
    {
      valueName: 'end month',
      initialQueryString: '?end=2023-01',
      restoredQueryString: '?end=2024-11',
      readValue: (dashboardState: DashboardHookState) => dashboardState.endDate,
      restoredValue: new Date(2024, 10),
      defaultValue: dataDefaultEndDate,
    },
    {
      valueName: 'day of week',
      initialQueryString: '?day=sat',
      restoredQueryString: '?day=sun',
      readValue: (dashboardState: DashboardHookState) => dashboardState.dayOfWeek,
      restoredValue: daysOfWeek.Sunday,
      defaultValue: daysOfWeek.Weekday,
    },
    {
      valueName: 'search text',
      initialQueryString: '?q=blue',
      restoredQueryString: '?q=silver',
      readValue: (dashboardState: DashboardHookState) => dashboardState.searchText,
      restoredValue: 'silver',
      defaultValue: '',
    },
    {
      valueName: 'modes',
      initialQueryString: '?buses=0',
      restoredQueryString: '?trains=0',
      readValue: (dashboardState: DashboardHookState) => dashboardState.modes,
      restoredValue: ['bus'],
      defaultValue: ['bus', 'train'],
    },
    {
      valueName: 'line selection',
      initialQueryString: '?lines=801',
      restoredQueryString: '?lines=802,803',
      readValue: (dashboardState: DashboardHookState) =>
        selectedLineIdsOf(dashboardState.lines),
      restoredValue: [802, 803],
      defaultValue: [],
    },
    {
      valueName: 'aggregate visibility',
      initialQueryString: '/',
      restoredQueryString: '?aggregate=1',
      readValue: (dashboardState: DashboardHookState) =>
        dashboardState.isAggregateVisible,
      restoredValue: true,
      defaultValue: false,
    },
    {
      valueName: 'context-log visibility',
      initialQueryString: '/',
      restoredQueryString: '?logs=1',
      readValue: (dashboardState: DashboardHookState) => dashboardState.showContextLogs,
      restoredValue: true,
      defaultValue: false,
    },
  ];

  it.each(restoredValueCases)(
    'restores the $valueName from the URL when the browser navigates',
    ({ initialQueryString, restoredQueryString, readValue, restoredValue }) => {
      window.history.replaceState({}, '', initialQueryString);
      const { result } = renderHook(() => useUserDashboardInput());

      moveBrowserToQueryString(restoredQueryString);

      expect(readValue(result.current)).toEqual(restoredValue);
    },
  );

  it.each(restoredValueCases)(
    'restores the default $valueName when the URL no longer has that parameter',
    ({ restoredQueryString, readValue, defaultValue }) => {
      window.history.replaceState({}, '', restoredQueryString);
      const { result } = renderHook(() => useUserDashboardInput());

      moveBrowserToQueryString('/');

      expect(readValue(result.current)).toEqual(defaultValue);
    },
  );

  it('restores all eight values at once from a single navigation', () => {
    const { result } = renderHook(() => useUserDashboardInput());

    moveBrowserToQueryString(queryStringWithEveryValueChanged);

    expect(readEveryDashboardValue(result.current)).toEqual({
      startDate: new Date(2021, 2),
      endDate: new Date(2023, 8),
      dayOfWeek: daysOfWeek.Sunday,
      searchText: 'silver',
      modes: ['train'],
      selectedLineIds: [802, 803],
      isAggregateVisible: true,
      showContextLogs: true,
    });
  });

  it('never renders a mix of old and new values while restoring', () => {
    window.history.replaceState({}, '', '?day=sat&lines=801');
    const renderedPairs: {
      dayOfWeek: DashboardHookState['dayOfWeek'];
      selectedLineIds: number[];
    }[] = [];
    renderHook(() => {
      const dashboardState = useUserDashboardInput();
      renderedPairs.push({
        dayOfWeek: dashboardState.dayOfWeek,
        selectedLineIds: selectedLineIdsOf(dashboardState.lines),
      });
      return dashboardState;
    });
    const renderCountBeforeRestore = renderedPairs.length;

    moveBrowserToQueryString('?day=sun&lines=802');

    const pairsRenderedDuringRestore = renderedPairs.slice(renderCountBeforeRestore);
    const oldDayWithNewLines = { dayOfWeek: daysOfWeek.Saturday, selectedLineIds: [802] };
    const newDayWithOldLines = { dayOfWeek: daysOfWeek.Sunday, selectedLineIds: [801] };
    expect(pairsRenderedDuringRestore).not.toContainEqual(oldDayWithNewLines);
    expect(pairsRenderedDuringRestore).not.toContainEqual(newDayWithOldLines);
    expect(renderedPairs[renderedPairs.length - 1]).toEqual({
      dayOfWeek: daysOfWeek.Sunday,
      selectedLineIds: [802],
    });
  });

  it('restores the newer line selection when the browser moves forward after back', () => {
    const { result } = renderHook(() => useUserDashboardInput());
    toggleLineById(result, 801);
    const addressAfterFirstSelection = window.location.search;
    toggleLineById(result, 802);
    const addressAfterSecondSelection = window.location.search;

    moveBrowserToQueryString(addressAfterFirstSelection);
    expect(selectedLineIdsOf(result.current.lines)).toEqual([801]);

    moveBrowserToQueryString(addressAfterSecondSelection);
    expect(selectedLineIdsOf(result.current.lines)).toEqual([801, 802]);
  });

  // Each case starts from a non-default view, so a failure to fall back would leave a visible difference.
  it.each([
    {
      parameterName: 'start',
      malformedQueryString:
        '?start=bogus&end=2023-01&day=sat&lines=801&aggregate=1&logs=1',
      readValue: (dashboardState: DashboardHookState) => dashboardState.startDate,
      defaultValue: new Date(2020, 6),
    },
    {
      parameterName: 'end',
      malformedQueryString:
        '?start=2022-03&end=2024-99&day=sat&lines=801&aggregate=1&logs=1',
      readValue: (dashboardState: DashboardHookState) => dashboardState.endDate,
      defaultValue: dataDefaultEndDate,
    },
    {
      parameterName: 'day',
      malformedQueryString:
        '?start=2022-03&end=2023-01&day=xyz&lines=801&aggregate=1&logs=1',
      readValue: (dashboardState: DashboardHookState) => dashboardState.dayOfWeek,
      defaultValue: daysOfWeek.Weekday,
    },
    {
      parameterName: 'lines',
      malformedQueryString:
        '?start=2022-03&end=2023-01&day=sat&lines=abc&aggregate=1&logs=1',
      readValue: (dashboardState: DashboardHookState) =>
        selectedLineIdsOf(dashboardState.lines),
      defaultValue: [],
    },
    {
      parameterName: 'aggregate',
      malformedQueryString:
        '?start=2022-03&end=2023-01&day=sat&lines=801&aggregate=yes&logs=1',
      readValue: (dashboardState: DashboardHookState) =>
        dashboardState.isAggregateVisible,
      defaultValue: false,
    },
    {
      parameterName: 'logs',
      malformedQueryString:
        '?start=2022-03&end=2023-01&day=sat&lines=801&aggregate=1&logs=2',
      readValue: (dashboardState: DashboardHookState) => dashboardState.showContextLogs,
      defaultValue: false,
    },
  ])(
    'falls back to the default $parameterName when the restored URL has a malformed $parameterName',
    ({ malformedQueryString, readValue, defaultValue }) => {
      window.history.replaceState(
        {},
        '',
        '?start=2022-03&end=2023-01&day=sat&lines=801&aggregate=1&logs=1',
      );
      const { result } = renderHook(() => useUserDashboardInput());

      moveBrowserToQueryString(malformedQueryString);

      expect(readValue(result.current)).toEqual(defaultValue);
    },
  );

  it.each([
    { linkName: 'a link with every value changed', queryString: queryStringWithEveryValueChanged },
    {
      linkName: 'a link with malformed values',
      queryString: '?start=bogus&end=2024-99&day=xyz&lines=abc,802&aggregate=yes&logs=1',
    },
  ])(
    'restores the same values a fresh load of $linkName produces',
    ({ queryString }) => {
      window.history.replaceState({}, '', queryString);
      const freshLoadHook = renderHook(() => useUserDashboardInput());
      const valuesFromFreshLoad = readEveryDashboardValue(freshLoadHook.result.current);
      freshLoadHook.unmount();

      window.history.replaceState({}, '', '?day=sat&lines=801&q=blue');
      const restoredHook = renderHook(() => useUserDashboardInput());
      moveBrowserToQueryString(queryString);

      expect(readEveryDashboardValue(restoredHook.result.current)).toEqual(
        valuesFromFreshLoad,
      );
    },
  );
});

describe('re-entry guard', () => {
  // The restored URLs below are typed by hand, so they differ from what the hook writes
  // back. A restore that wrongly pushed would then write a different URL, not an identical one.
  it('creates no history entry when restoring from history', () => {
    const { result } = renderHook(() => useUserDashboardInput());
    toggleLineById(result, 801);
    const { pushStateSpy } = spyOnHistoryWrites();
    const historyLengthBeforeRestore = window.history.length;

    moveBrowserToQueryString('?day=sat');

    expect(pushStateSpy).not.toHaveBeenCalled();
    expect(window.history.length).toBe(historyLengthBeforeRestore);
  });

  it('keeps moving backwards when back is restored repeatedly', () => {
    const { result } = renderHook(() => useUserDashboardInput());
    const { pushStateSpy } = spyOnHistoryWrites();
    toggleLineById(result, 801);
    toggleLineById(result, 802);

    moveBrowserToQueryString('?lines=801');
    expect(selectedLineIdsOf(result.current.lines)).toEqual([801]);

    moveBrowserToQueryString('/');
    expect(selectedLineIdsOf(result.current.lines)).toEqual([]);

    expect(pushStateSpy).toHaveBeenCalledTimes(2);
  });

  it('rewrites a malformed restored URL with its fallbacks without creating an entry', () => {
    const { result } = renderHook(() => useUserDashboardInput());
    toggleLineById(result, 801);
    const { pushStateSpy } = spyOnHistoryWrites();

    moveBrowserToQueryString('?start=bogus');

    expect(window.location.search).toContain('start=2020-07');
    expect(pushStateSpy).not.toHaveBeenCalled();
  });

  it('creates an entry for a line change made right after restoring a URL identical to the current view', () => {
    const { result } = renderHook(() => useUserDashboardInput());
    moveBrowserToQueryString(window.location.search);
    const { pushStateSpy } = spyOnHistoryWrites();

    toggleLineById(result, 801);

    expect(pushStateSpy).toHaveBeenCalledTimes(1);
  });

  it('stops listening for browser navigation after unmount', () => {
    const addEventListenerSpy = vi.spyOn(window, 'addEventListener');
    const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');

    const { unmount } = renderHook(() => useUserDashboardInput());
    const popstateRegistrations = addEventListenerSpy.mock.calls.filter(
      ([eventName]) => eventName === 'popstate',
    );
    unmount();

    expect(popstateRegistrations).toHaveLength(1);
    const [, restoreHandler] = popstateRegistrations[0];
    expect(removeEventListenerSpy).toHaveBeenCalledWith('popstate', restoreHandler);
  });
});
