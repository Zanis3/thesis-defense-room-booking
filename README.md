# IV-DCSAD GROUP 2

Members:
- MANZANILLO, Maveric Brycel
- PAGAD, Euvert Zion P.
- TALIGATOS, John Lenard M.

# CASE STUDY DESCRIPTION

## 𝗖𝗮𝘀𝗲 𝟳: 𝗧𝗵𝗲𝘀𝗶𝘀 𝗗𝗲𝗳𝗲𝗻𝘀𝗲 𝗥𝗼𝗼𝗺 𝗕𝗼𝗼𝗸𝗶𝗻𝗴

A college department has 3 rooms for thesis defenses in the last month of the semester. A thesis group leader requests a room and a time slot. The department secretary approves or moves the request. Panel members check the final schedule on their phone.

## Expected Traffic
- 150 users per day
- 30,000 requests per month

## Constraints
- Two groups must never get the same room at the same time.
- Requests peak in the 2 weeks before defense week.

## Services you can use
You can use these services. You do not need all of them, and you can use them in another way. Your build must meet the case, the expected traffic, and the constraints.
- 𝗩𝗣𝗖: Your group's public and private subnets in the IV-DCSAD section VPC. The EC2 instance sits in your public subnet. Your private subnet stays private and holds nothing that faces the internet.
- 𝗘𝗖𝟮: One t3.micro with the group's own security group runs the secretary's admin page, where the secretary approves or moves requests.
- 𝗦𝟯: The static website with the room calendar and the request form.
- 𝗔𝗣𝗜 𝗚𝗮𝘁𝗲𝘄𝗮𝘆, 𝗟𝗮𝗺𝗯𝗱𝗮, 𝗮𝗻𝗱 𝗗𝘆𝗻𝗮𝗺𝗼𝗗𝗕: API Gateway (HTTP API) takes the requests. Lambda checks for a clash before it saves a booking. DynamoDB stores the rooms and the bookings.
- 𝗜𝗔𝗠: If you use Lambda: The Lambda role can only get, put, update, and query items in your group's one DynamoDB table. It can also write its own function's logs. You write this policy and explain it in your defense, not in the PDF. Your lab user cannot change the role, which is already set up for your build.
- Build everything in ap-southeast-1 (Singapore).

## Dates
- Your PDF is due 𝗦𝘂𝗻𝗱𝗮𝘆, 𝗡𝗼𝘃𝗲𝗺𝗯𝗲𝗿 𝟮𝟮, 𝟲:𝟬𝟬 𝗣𝗠. Use the Track B template.
- You present on IV-DCSAD night, 𝗠𝗼𝗻𝗱𝗮𝘆, 𝗡𝗼𝘃𝗲𝗺𝗯𝗲𝗿 𝟮𝟯, 𝟳:𝟬𝟬 𝗣𝗠.
