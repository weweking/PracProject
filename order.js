console.log("1: order.js выполнен");

const log = document.getElementById("order-log");
if (log) {
  const item = document.createElement("li");
  item.textContent = "order.js (первый defer-скрипт)";
  log.append(item);
}
