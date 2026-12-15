console.log("2: order2.js выполнен");

$("#order-log").append(
  $("<li>", { text: "order2.js (второй defer-скрипт)" })
);
