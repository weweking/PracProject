console.log("2: order2.js выполнен");

const log = document.getElementById("order-log");
if (log) {
  const item = document.createElement("li");
  item.textContent = "order2.js (второй defer-скрипт)";
  log.append(item);
}
