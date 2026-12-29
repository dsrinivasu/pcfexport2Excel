import {IInputs, IOutputs} from "./generated/ManifestTypes";
import { Injectable } from '@angular/core';
import * as ExcelJS from 'exceljs';

const EXCEL_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8';
const EXCEL_EXTENSION = '.xlsx';

export class excelexport implements ComponentFramework.StandardControl<IInputs, IOutputs> {
	private button: HTMLButtonElement;
	private filename:string;
	private _notifyOutputChanged: () => void;
	private printable:string;
	private testss:JSON;

	/**
	 * Empty constructor.
	 */
	constructor()
	{

	}

	/**
	 * Used to initialize the control instance. Controls can kick off remote server calls and other initialization actions here.
	 * Data-set values are not initialized here, use updateView.
	 * @param context The entire property bag available to control via Context Object; It contains values as set up by the customizer mapped to property names defined in the manifest, as well as utility functions.
	 * @param notifyOutputChanged A callback method to alert the framework that the control has new outputs ready to be retrieved asynchronously.
	 * @param state A piece of data that persists in one session for a single user. Can be set at any point in a controls life cycle by calling 'setControlState' in the Mode interface.
	 * @param container If a control is marked control-type='standard', it will receive an empty div element within which it can render its content.
	 */
	public init(context: ComponentFramework.Context<IInputs>, notifyOutputChanged: () => void, state: ComponentFramework.Dictionary, container:HTMLDivElement)
	{
		// Add control initialization code
		this.button = document.createElement("button");
		// Get the localized string from localized string
		if(context.parameters.ButtonText.raw)
		{
			this.button.innerHTML = context.parameters.ButtonText.raw;
		}
		this.button.classList.add("SimpleIncrement_Button_Style");
		if(context.parameters.BackgroundColor.raw){
			this.button.style.backgroundColor = context.parameters.BackgroundColor.raw;
		}; 
		if(context.parameters.TextColor.raw)
		{
			this.button.style.color = context.parameters.TextColor.raw;
		};
		if(context.parameters.TextSize.raw)
		{
			this.button.style.fontSize = context.parameters.TextSize.raw;
		};
		if(context.parameters.Font.raw)
		{
			this.button.style.fontFamily = context.parameters.Font.raw;
		};
		this._notifyOutputChanged = notifyOutputChanged;
		//this.button.addEventListener("click", (event) => { this._value = this._value + 1; this._notifyOutputChanged();});
		this.button.addEventListener("click", this.onButtonClick.bind(this));
		// Adding the label and button created to the container DIV.
		this.button.style.width = container.style.width;
		if(context.parameters.ButtonHeight.raw)
		{
			this.button.style.height = context.parameters.ButtonHeight.raw + "px";
		};

		container.id = "containerid";
		container.appendChild(this.button);
	}


	/**
	 * Called when any value in the property bag has changed. This includes field values, data-sets, global values such as container height and width, offline status, control metadata values such as label, visible, etc.
	 * @param context The entire property bag available to control via Context Object; It contains values as set up by the customizer mapped to names defined in the manifest, as well as utility functions
	 */
	public updateView(context: ComponentFramework.Context<IInputs>): void
	{
		// Add code to update control view
		if(context.parameters.dataToExport.raw)
		{
			this.printable = context.parameters.dataToExport.raw;
		};
		if( context.parameters.FileName.raw)
		{
		this.filename = context.parameters.FileName.raw+".xlsx";
		};
		if(context.parameters.ButtonText.raw)
		{
			this.button.innerHTML = context.parameters.ButtonText.raw;
		};
		if(context.parameters.BackgroundColor.raw){
			this.button.style.backgroundColor = context.parameters.BackgroundColor.raw;
		}; 
		if(context.parameters.TextColor.raw)
		{
			this.button.style.color = context.parameters.TextColor.raw;
		};
		if(context.parameters.TextSize.raw)
		{
			this.button.style.fontSize = context.parameters.TextSize.raw;
		};
		if(context.parameters.Font.raw)
		{
			this.button.style.fontFamily = context.parameters.Font.raw;
		};
		if(context.parameters.ButtonHeight.raw)
		{
			this.button.style.height = context.parameters.ButtonHeight.raw + "px";
		};
	}

	private async onButtonClick(event: Event): Promise<void> {
		const testss = JSON.parse(this.printable);
		const workbook = new ExcelJS.Workbook();
		const worksheet = workbook.addWorksheet("data");
		const hasHeaderConfig = testss && !Array.isArray(testss) && Array.isArray(testss.headers) && Array.isArray(testss.rows);
		const rows = hasHeaderConfig ? testss.rows : (Array.isArray(testss) ? testss : [testss]);
		const heading = hasHeaderConfig && typeof testss.heading === "string" && testss.heading.trim() ? testss.heading : undefined;
		let columns: Array<{header: string; key: string; width: number}> = [];

		if(hasHeaderConfig || rows.length > 0)
		{
			columns = hasHeaderConfig
				? testss.headers.map((header: {name: string; width?: number}) => ({
					header: header.name,
					key: header.name,
					width: typeof header.width === "number" && header.width > 0 ? header.width : 9
				}))
				: Object.keys(rows[0]).map(key => ({header: key, key: key, width: 9}));
			worksheet.columns = columns;
			worksheet.addRows(rows);
		}

		const border: Partial<ExcelJS.Borders> = {
			top: {style: "thin", color: {argb: "FF000000"}},
			right: {style: "thin", color: {argb: "FF000000"}},
			bottom: {style: "thin", color: {argb: "FF000000"}},
			left: {style: "thin", color: {argb: "FF000000"}}
		};

		if(heading && columns.length > 0)
		{
			worksheet.insertRow(1, [heading]);
			worksheet.mergeCells(1, 1, 1, columns.length);
			const headingCell = worksheet.getCell(1, 1);
			headingCell.fill = {
				type: "pattern",
				pattern: "solid",
				fgColor: {argb: "FF0000FF"}
			};
			headingCell.font = {bold: true, color: {argb: "FFFFFFFF"}};
			headingCell.alignment = {horizontal: "center", vertical: "middle"};
			headingCell.border = border;
			worksheet.getRow(1).height = 25;
		}

		const headerRowNumber = heading ? 2 : 1;
		worksheet.eachRow({includeEmpty: true}, row => {
			let requiredLines = 1;
			row.eachCell({includeEmpty: true}, cell => {
				if(row.number === 1 && heading)
				{
					return;
				}
				cell.border = border;
				cell.alignment = {wrapText: true, vertical: "middle"};

				if(row.number === headerRowNumber)
				{
					cell.fill = {
						type: "pattern",
						pattern: "solid",
						fgColor: {argb: "FF0000FF"}
					};
					cell.font = {bold: true, color: {argb: "FFFFFFFF"}};
				}
				else if(row.number > headerRowNumber)
				{
					const text = cell.value === null || cell.value === undefined ? "" : String(cell.value);
					const columnWidth = worksheet.getColumn(cell.col).width || 10;
					const explicitLines = text.split(/\r?\n/);
					const cellLines = explicitLines.reduce((total, line) => {
						return total + Math.max(1, Math.ceil(line.length / Math.max(1, columnWidth)));
					}, 0);
					requiredLines = Math.max(requiredLines, cellLines);
				}
			});
			row.height = row.number === headerRowNumber ? 20 : (row.number > headerRowNumber ? Math.max(15, requiredLines * 15) : row.height);
		});

		const buffer = await workbook.xlsx.writeBuffer();
		const blob = new Blob([buffer], {type: EXCEL_TYPE});
		const url = URL.createObjectURL(blob);
		const anchor = document.createElement("a");
		anchor.href = url;
		anchor.download = this.filename;
		anchor.style.display = "none";
		document.body.appendChild(anchor);
		anchor.click();
		document.body.removeChild(anchor);
		URL.revokeObjectURL(url);
	}

	/** 
	 * It is called by the framework prior to a control receiving new data. 
	 * @returns an object based on nomenclature defined in manifest, expecting object[s] for property marked as “bound” or “output”
	 */
	public getOutputs(): IOutputs
	{
		return {};
	}

	/** 
	 * Called when the control is to be removed from the DOM tree. Controls should use this call for cleanup.
	 * i.e. cancelling any pending remote calls, removing listeners, etc.
	 */
	public destroy(): void
	{
		// Add code to cleanup control if necessary
	}
}