import "./style.css";
import * as d3 from "d3";

const url =
  "https://raw.githubusercontent.com/freeCodeCamp/ProjectReferenceData/master/global-temperature.json";

const initRender = () => {
  d3.select("#app").html(`
  <section>
    <div class="heading">
      <h1 id="title">Monthly Global Land-Surface Temperature</h1>
      <p id="description"></p>
    </div>
    <svg id="chart"></svg>
  </section>
  <div id="tooltip"></div>
  `);
};

const renderChart = () => {
  //define margin and chart dimensions
  const margin = { top: 20, right: 120, bottom: 110, left: 140 };
  const width = 1603 - margin.left - margin.right;
  const height = 540 - margin.top - margin.bottom;

  //define formats
  const tempFormat = d3.format(".1f");
  const monthFormat = d3.timeFormat("%B");

  //define chart
  const chart = d3
    .select("#chart")
    .attr("width", width + margin.left + margin.right)
    .attr("height", height + margin.top + margin.bottom)
    .append("g")
    .attr("transform", `translate(${margin.left}, ${margin.top})`);

  //initialize tooltip
  const tooltip = d3.select("#tooltip");
  tooltip.style("opacity", 0);

  //get data
  d3.json(url)
    .then((data) => {
      //map data
      const baseTemp = data.baseTemperature;
      const mappedData = data.monthlyVariance.map((d) => ({
        ...d,
        month: new Date(1970, d.month - 1),
        variance: Number(tempFormat(d.variance).replace("−", "-")),
        temp: Number(tempFormat(baseTemp + d.variance)),
      }));

      const years = mappedData.map((d) => d.year);
      const months = mappedData.map((d) => d.month);

      //set description
      d3.select("#description").text(
        `${Math.min(...years)} - ${Math.max(...years)}: base temperature ${baseTemp}℃`,
      );

      //define scales
      const xScale = d3.scaleBand().domain(years).range([0, width]);
      const yScale = d3.scaleBand().domain(months).range([0, height]);

      const colorScale = d3
        .scaleQuantize()
        .domain(d3.extent(mappedData, (d) => d.temp))
        .range(d3.schemeRdYlBu[11].reverse());

      //define axes
      const xAxis = d3
        .axisBottom()
        .scale(xScale)
        .tickValues(xScale.domain().filter((y) => y % 10 === 0))
        .tickSize(10);
      const yAxis = d3
        .axisLeft()
        .scale(yScale)
        .tickFormat(monthFormat)
        .tickSize(10);

      //set axes in chart
      chart
        .append("g")
        .attr("id", "x-axis")
        .attr("transform", `translate(0, ${height})`)
        .call(xAxis)
        .append("text")
        .attr("x", width / 2)
        .attr("y", 50)
        .attr("text-anchor", "middle")
        .style("fill", "black")
        .style("font-size", "0.75rem")
        .text("Years");

      chart
        .append("g")
        .attr("id", "y-axis")
        .call(yAxis)
        .append("text")
        .attr("x", -(height / 2))
        .attr("y", -margin.right)
        .attr("transform", "rotate(-90)")
        .attr("text-anchor", "middle")
        .style("fill", "black")
        .style("font-size", "0.75rem")
        .text("Months");

      //set data
      chart
        .append("g")
        .selectAll(".cell")
        .data(mappedData)
        .join("rect")
        .attr("class", "cell")
        .attr("data-month", (d, i) => data.monthlyVariance[i].month - 1)
        .attr("data-year", (d) => d.year)
        .attr("data-temp", (d) => d.temp)
        .attr("width", (d) => xScale.bandwidth())
        .attr("height", (d) => yScale.bandwidth())
        .attr("x", (d) => xScale(d.year))
        .attr("y", (d) => yScale(d.month))
        .style("fill", (d) => colorScale(d.temp))
        .on("mouseover", function (e) {
          const hoveredItem = d3.select(this);
          const { width: tooltipWidth, height: tooltipHeight } = tooltip
            .node()
            .getBoundingClientRect();
          const cellHeight = hoveredItem.attr("height");
          const x = e.pageX - tooltipWidth / 2 + "px";
          const y = e.pageY - cellHeight - tooltipHeight + "px";
          const d = hoveredItem.datum();

          tooltip
            .attr("data-year", d.year)
            .style("left", x)
            .style("top", y)
            .style("opacity", 0.8).html(`
            ${d.year} - ${monthFormat(d.month)}
            <br>
            ${d.temp}℃
            <br>
            ${d.variance}℃
          `);
        })
        .on("mouseout", function () {
          tooltip.style("opacity", 0);
        });

      //create legend
      const legend = chart
        .append("g")
        .attr("id", "legend")
        .attr("transform", `translate(0, ${height + 90})`);
      const legendWidth = width / 3.2;
      const legendDomain = colorScale.thresholds();

      const legendXScale = d3
        .scaleBand()
        .domain(legendDomain)
        .range([0, legendWidth])
        .paddingOuter(0.5);
      const legendXAxis = d3
        .axisBottom()
        .scale(legendXScale)
        .tickFormat(tempFormat)
        .tickSize(10);

      legend.append("g").call(legendXAxis);

      legend
        .append("g")
        .selectAll("rect")
        .data(legendDomain.slice(0, legendDomain.length - 1))
        .join("rect")
        .attr("class", "legend-cell")
        .attr("width", legendXScale.bandwidth())
        .attr("height", 30)
        .attr("x", (d) => legendXScale(d) + legendXScale.bandwidth() / 2) //to offset the cell to start from the tick
        .attr("y", -30)
        .style("fill", (d) => colorScale(d));
    })
    .catch((err) => {
      console.log(err);
    });
};

d3.select(document).on("DOMContentLoaded", () => {
  initRender();
  renderChart();
});
