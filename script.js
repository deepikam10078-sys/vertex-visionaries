"use strict";

// ======================================
// SOCIAL NETWORK ANALYSIS
// VERTEX VISIONARIES
// ======================================

const initialNodes = ["A", "B", "C", "D", "E"];

const initialMatrix = [
  [0, 1, 1, 0, 0],
  [1, 0, 1, 1, 0],
  [1, 1, 0, 0, 0],
  [0, 1, 0, 0, 1],
  [0, 0, 0, 1, 0]
];

let nodes = [...initialNodes];
let matrix = initialMatrix.map(row => [...row]);
let selectedNode = -1;

const $ = id => document.getElementById(id);

function createEmptyMatrix(size) {
  return Array.from({ length: size }, () => Array(size).fill(0));
}

function getDegrees() {
  return matrix.map(row => row.reduce((sum, value) => sum + value, 0));
}

function getEdgeCount() {
  let count = 0;
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      if (matrix[i][j] === 1) count++;
    }
  }
  return count;
}

function getComponents() {
  const visited = new Set();
  let components = 0;

  for (let i = 0; i < nodes.length; i++) {
    if (visited.has(i)) continue;

    components++;
    const stack = [i];
    visited.add(i);

    while (stack.length) {
      const current = stack.pop();

      for (let j = 0; j < nodes.length; j++) {
        if (matrix[current][j] === 1 && !visited.has(j)) {
          visited.add(j);
          stack.push(j);
        }
      }
    }
  }

  return components;
}

function getStatistics() {
  const degrees = getDegrees();
  const edges = getEdgeCount();
  const possibleEdges = nodes.length * (nodes.length - 1) / 2;
  const density = possibleEdges ? edges / possibleEdges * 100 : 0;

  return {
    nodes: nodes.length,
    edges,
    density,
    averageDegree: nodes.length
      ? degrees.reduce((sum, value) => sum + value, 0) / nodes.length
      : 0,
    components: getComponents(),
    isolated: degrees.filter(degree => degree === 0).length,
    degrees
  };
}

// ======================================
// MATRIX EDITOR
// ======================================

function renderMatrix() {
  const table = $("matrix-table");
  let html = "<thead><tr><th></th>";

  nodes.forEach(node => {
    html += `<th>${node}</th>`;
  });

  html += "</tr></thead><tbody>";

  nodes.forEach((node, row) => {
    html += `<tr><th>${node}</th>`;

    nodes.forEach((_, col) => {
      const disabled = row === col ? "disabled" : "";
      html += `
        <td>
          <input
            class="matrix-cell"
            type="number"
            min="0"
            max="1"
            step="1"
            value="${matrix[row][col]}"
            data-row="${row}"
            data-col="${col}"
            aria-label="Connection from ${node} to ${nodes[col]}"
            ${disabled}
          >
        </td>`;
    });

    html += "</tr>";
  });

  html += "</tbody>";
  table.innerHTML = html;

  table.querySelectorAll(".matrix-cell").forEach(input => {
    input.addEventListener("change", handleMatrixChange);
  });

  $("matrix-validation").textContent = "✓ Valid symmetric matrix";
}

function handleMatrixChange(event) {
  const input = event.target;
  const row = Number(input.dataset.row);
  const col = Number(input.dataset.col);
  const value = Number(input.value);

  if (!Number.isInteger(value) || (value !== 0 && value !== 1)) {
    input.value = matrix[row][col];
    $("matrix-validation").textContent = "Enter only 0 or 1.";
    return;
  }

  if (row === col) {
    input.value = 0;
    return;
  }

  matrix[row][col] = value;
  matrix[col][row] = value;

  renderAll();
}

// ======================================
// NETWORK GRAPH
// ======================================

function getNodePositions() {
  const centerX = 300;
  const centerY = 210;
  const radius = Math.min(155, 75 + nodes.length * 9);

  return nodes.map((_, index) => {
    const angle = (2 * Math.PI * index / nodes.length) - Math.PI / 2;

    return {
      x: centerX + radius * Math.cos(angle),
      y: centerY + radius * Math.sin(angle)
    };
  });
}

function renderGraph() {
  const svg = $("network-graph");
  const positions = getNodePositions();
  const ns = "http://www.w3.org/2000/svg";

  svg.innerHTML = "";

  function addSvgElement(tag, attributes, parent = svg) {
    const element = document.createElementNS(ns, tag);

    Object.entries(attributes).forEach(([key, value]) => {
      element.setAttribute(key, value);
    });

    parent.appendChild(element);
    return element;
  }

  // Draw connections
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      if (matrix[i][j] !== 1) continue;

      const isActive = selectedNode === -1 ||
        selectedNode === i || selectedNode === j;

      addSvgElement("line", {
        x1: positions[i].x,
        y1: positions[i].y,
        x2: positions[j].x,
        y2: positions[j].y,
        class: isActive ? "graph-edge active" : "graph-edge",
        opacity: isActive ? "1" : "0.2"
      });
    }
  }

  // Draw nodes
  nodes.forEach((node, index) => {
    const position = positions[index];
    const group = addSvgElement("g", {
      role: "button",
      tabindex: "0",
      "aria-label": `Select node ${node}`
    });

    const isNeighbor = selectedNode !== -1 &&
      matrix[selectedNode][index] === 1;

    const circle = document.createElementNS(ns, "circle");
    circle.setAttribute("cx", position.x);
    circle.setAttribute("cy", position.y);
    circle.setAttribute("r", "23");

    let className = "graph-node";
    if (selectedNode === index) className += " selected";
    else if (isNeighbor) className += " neighbor";

    circle.setAttribute("class", className);
    group.appendChild(circle);

    const label = document.createElementNS(ns, "text");
    label.setAttribute("x", position.x);
    label.setAttribute("y", position.y);
    label.setAttribute("class", "graph-label");
    label.textContent = node;
    group.appendChild(label);

    group.addEventListener("click", () => selectNode(index));

    group.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectNode(index);
      }
    });
  });

  $("selected-label").textContent = selectedNode === -1
    ? "Selected: None"
    : `Selected: ${nodes[selectedNode]}`;
}

function selectNode(index) {
  selectedNode = selectedNode === index ? -1 : index;
  renderGraph();
}

// ======================================
// NETWORK STATISTICS
// ======================================

function renderStatistics() {
  const stats = getStatistics();

  $("stat-nodes").textContent = stats.nodes;
  $("stat-edges").textContent = stats.edges;
  $("stat-density").textContent = `${stats.density.toFixed(1)}%`;
  $("stat-degree").textContent = stats.averageDegree.toFixed(2);
  $("stat-components").textContent = stats.components;
  $("stat-isolated").textContent = stats.isolated;
  $("node-count-label").textContent =
    `${stats.nodes} ${stats.nodes === 1 ? "node" : "nodes"}`;
}

// ======================================
// VISUAL ANALYTICS
// ======================================

function renderDegreeChart() {
  const container = $("degree-chart");
  const degrees = getDegrees();
  const maximum = Math.max(1, ...degrees);

  container.innerHTML = "";

  nodes.forEach((node, index) => {
    const row = document.createElement("div");
    row.className = "degree-row";

    const name = document.createElement("strong");
    name.textContent = node;

    const track = document.createElement("div");
    track.className = "degree-track";

    const fill = document.createElement("div");
    fill.className = "degree-fill";
    fill.style.width = `${degrees[index] / maximum * 100}%`;

    track.appendChild(fill);

    const value = document.createElement("span");
    value.textContent = degrees[index];

    row.append(name, track, value);
    container.appendChild(row);
  });
}

function renderInsights() {
  const container = $("insights-list");
  const stats = getStatistics();

  const highestDegree = Math.max(...stats.degrees);
  const highestIndex = stats.degrees.indexOf(highestDegree);

  const messages = [
    `The network contains ${stats.nodes} nodes and ${stats.edges} unique connections.`,
    `Node ${nodes[highestIndex]} has the highest degree with ${highestDegree} connection(s).`,
    `The average degree of this network is ${stats.averageDegree.toFixed(2)}.`,
    `The network density is ${stats.density.toFixed(1)}%.`,
    stats.components === 1
      ? "All nodes belong to one connected component."
      : `The network has ${stats.components} separate connected components.`,
    stats.isolated === 0
      ? "There are no isolated nodes."
      : `There are ${stats.isolated} isolated node(s).`
  ];

  container.innerHTML = "";

  messages.forEach(message => {
    const item = document.createElement("div");
    item.className = "insight";
    item.textContent = message;
    container.appendChild(item);
  });
}

// ======================================
// ADD AND REMOVE NODES
// ======================================

function addNode() {
  if (nodes.length >= 15) {
    alert("Maximum limit is 15 nodes.");
    return;
  }

  let newName = `N${nodes.length + 1}`;
  let counter = 1;

  while (nodes.includes(newName)) {
    counter++;
    newName = `N${counter}`;
  }

  const newSize = nodes.length + 1;
  const updatedMatrix = createEmptyMatrix(newSize);

  for (let i = 0; i < nodes.length; i++) {
    for (let j = 0; j < nodes.length; j++) {
      updatedMatrix[i][j] = matrix[i][j];
    }
  }

  nodes.push(newName);
  matrix = updatedMatrix;
  selectedNode = -1;

  renderAll();
}

function removeNode() {
  if (nodes.length <= 1) {
    alert("At least one node must remain.");
    return;
  }

  const lastIndex = nodes.length - 1;
  nodes.splice(lastIndex, 1);

  matrix = matrix
    .slice(0, lastIndex)
    .map(row => row.slice(0, lastIndex));

  selectedNode = -1;
  renderAll();
}

// ======================================
// SAMPLE NETWORK AND RESET
// ======================================

function loadSample() {
  nodes = [...initialNodes];
  matrix = initialMatrix.map(row => [...row]);
  selectedNode = -1;
  renderAll();
}

function resetNetwork() {
  nodes = ["A", "B", "C", "D", "E"];
  matrix = createEmptyMatrix(5);
  selectedNode = -1;
  renderAll();
}

// ======================================
// EXPORT CSV
// ======================================

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

function exportCSV() {
  const rows = [
    ["Node", ...nodes],
    ...nodes.map((node, index) => [node, ...matrix[index]])
  ];

  const csv = rows
    .map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(","))
    .join("\n");

  downloadFile("network-adjacency-matrix.csv", csv, "text/csv;charset=utf-8");
}

// ======================================
// EXPORT JSON
// ======================================

function exportJSON() {
  const data = {
    project: "Social Network Analysis Using Adjacency Matrices",
    team: "VERTEX VISIONARIES",
    networkType: "Undirected",
    nodes,
    adjacencyMatrix: matrix,
    statistics: getStatistics()
  };

  downloadFile(
    "network-analysis.json",
    JSON.stringify(data, null, 2),
    "application/json"
  );
}

// ======================================
// PRINTABLE REPORT
// ======================================

function printReport() {
  window.print();
}

// ======================================
// INITIALIZE AND UPDATE
// ======================================

function renderAll() {
  renderMatrix();
  renderGraph();
  renderStatistics();
  renderDegreeChart();
  renderInsights();
}

$("sample-btn").addEventListener("click", loadSample);
$("add-node-btn").addEventListener("click", addNode);
$("remove-node-btn").addEventListener("click", removeNode);
$("reset-btn").addEventListener("click", resetNetwork);
$("csv-btn").addEventListener("click", exportCSV);
$("json-btn").addEventListener("click", exportJSON);
$("report-btn").addEventListener("click", printReport);

// Start the application
renderAll();