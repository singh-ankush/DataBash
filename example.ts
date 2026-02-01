const { DataBash } = require("./src/core/DataBash");

  

(async () => {

  let data = await DataBash.retrieveRows("show me the orders where quantity is below 5");
  console.log(data);
  process.exit(0); 

  
//  await DataBash.retrieveRows("Get orders where quantity is below 5")
//   .then(console.log)
//   .catch(console.error)
//   .finally(() => {
//     process.exit(0); // Explicitly terminate the process
//   });

})();