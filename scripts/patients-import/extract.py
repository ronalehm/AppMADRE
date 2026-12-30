"""Writes the cells of docs/matriz.xlsx to data/extracted.json, without any rule.

    python -I scripts/patients-import/extract.py [workbook.xlsx [extracted.json]]

The format is documented at the top of rules.mjs. The output holds personal data:
data/ is ignored by git and the console only shows counts.
"""

import datetime
import json
import logging
import os
import re
import sys
import warnings
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path

from openpyxl import load_workbook

HERE = Path(__file__).resolve().parent
HYPERLINK = re.compile(
    r'^=HYPERLINK\(\s*"((?:[^"]|"")*)"\s*(?:[,;]\s*"((?:[^"]|"")*)"\s*)?', re.IGNORECASE
)


def plain(value):
    if isinstance(value, datetime.datetime):
        midnight = value.time() == datetime.time()
        return value.date().isoformat() if midnight else value.isoformat(timespec="seconds")
    if isinstance(value, datetime.date):
        return value.isoformat()
    if isinstance(value, datetime.time):
        return value.strftime("%H:%M:%S")
    if isinstance(value, datetime.timedelta):
        minutes, seconds = divmod(int(value.total_seconds()), 60)
        return "%02d:%02d:%02d" % (*divmod(minutes, 60), seconds)
    if isinstance(value, float) and value.is_integer():
        return int(value)
    if value is None or isinstance(value, (str, int, float)):
        return value
    return str(value)


def read_cell(cell, formula_cell):
    value = cell.value
    link = None
    formula = formula_cell.value
    match = HYPERLINK.match(formula) if isinstance(formula, str) else None
    if match:
        link = match.group(1).replace('""', '"')
        if value is None:  # never calculated: use the literal label, if any
            value = (match.group(2) or match.group(1)).replace('""', '"')
    elif formula_cell.hyperlink:
        link = formula_cell.hyperlink.location or formula_cell.hyperlink.target
    return {"value": plain(value), "link": link} if link else plain(value)


def read_sheet(values, formulas):
    size = {"min_row": 1, "min_col": 1, "max_row": formulas.max_row, "max_col": formulas.max_column}
    rows = zip(values.iter_rows(**size), formulas.iter_rows(**size))
    return {
        "name": formulas.title,
        "hidden": formulas.sheet_state != "visible",
        "rows": [list(map(read_cell, *pair)) for pair in rows],
    }


def read_workbook(source):
    # openpyxl warns, logs and prints with sheet names and cell values: nothing
    # it says may reach the console.
    warnings.simplefilter("ignore")
    logging.disable(logging.CRITICAL)
    with open(os.devnull, "w") as void, redirect_stdout(void), redirect_stderr(void):
        # Two loads: one gives the calculated values, the other the formulas.
        values = load_workbook(source, data_only=True)
        formulas = load_workbook(source)
        return [read_sheet(values[sheet.title], sheet) for sheet in formulas.worksheets]


def main(source, target):
    sheets = read_workbook(source)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps({"sheets": sheets}, ensure_ascii=False), encoding="utf-8")
    print("OK hojas: %d, filas: %d" % (len(sheets), sum(len(sheet["rows"]) for sheet in sheets)))


if __name__ == "__main__":
    arguments = [Path(argument) for argument in sys.argv[1:3]]
    source = arguments[0] if arguments else HERE.parents[1] / "docs" / "matriz.xlsx"
    target = arguments[1] if len(arguments) > 1 else HERE / "data" / "extracted.json"
    try:
        main(source, target)
    except Exception as error:  # the message may quote cells, sheets or paths
        sys.exit("FAIL %s" % type(error).__name__)
