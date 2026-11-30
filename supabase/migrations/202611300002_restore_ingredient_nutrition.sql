-- Restore saved ingredient API data (100 g basis), never package facts.
-- Source: prior catalog/imported-products.json, fetched 2026-10-26.
begin;
update public.products p set serving_size='100 g',nutrients=v.nutrients,
 nutrition_source='spoonacular-ingredient',
 nutrition_source_url='https://api.spoonacular.com/food/ingredients/'||v.ingredient_id||'/information?amount=100&unit=g'
from (values
(9003,'apple','{"proteinG":0.26,"carbsG":13.8,"sugarsG":10.4,"caloriesKcal":52,"fatG":0.17,"saturatedFatG":0.03,"fiberG":2.4,"sodiumMg":1,"cholesterolMg":0,"potassiumMg":107,"calciumMg":6,"ironMg":0.12}'::jsonb),
(11124,'carrot','{"proteinG":0.93,"carbsG":9.58,"sugarsG":4.74,"caloriesKcal":41,"fatG":0.24,"saturatedFatG":0.03,"fiberG":2.8,"sodiumMg":69,"cholesterolMg":0,"potassiumMg":320,"calciumMg":33,"ironMg":0.3}'::jsonb),
(5062,'chicken breast','{"proteinG":21.23,"carbsG":0,"sugarsG":0,"caloriesKcal":114,"fatG":2.59,"saturatedFatG":0.57,"fiberG":0,"sodiumMg":116,"cholesterolMg":64,"potassiumMg":370,"calciumMg":5,"ironMg":0.37}'::jsonb),
(15076,'salmon','{"proteinG":19.84,"carbsG":0,"sugarsG":null,"caloriesKcal":142,"fatG":6.34,"saturatedFatG":0.98,"fiberG":0,"sodiumMg":44,"cholesterolMg":55,"potassiumMg":490,"calciumMg":12,"ironMg":0.8}'::jsonb),
(9040,'banana','{"proteinG":1.09,"carbsG":22.8,"sugarsG":12.2,"caloriesKcal":89,"fatG":0.33,"saturatedFatG":0.11,"fiberG":2.6,"sodiumMg":1,"cholesterolMg":0,"potassiumMg":358,"calciumMg":5,"ironMg":0.26}'::jsonb),
(11090,'broccoli','{"proteinG":2.82,"carbsG":6.64,"sugarsG":1.7,"caloriesKcal":34,"fatG":0.37,"saturatedFatG":0.11,"fiberG":2.6,"sodiumMg":33,"cholesterolMg":0,"potassiumMg":316,"calciumMg":47,"ironMg":0.73}'::jsonb),
(9200,'orange','{"proteinG":0.94,"carbsG":11.8,"sugarsG":9.35,"caloriesKcal":47,"fatG":0.12,"saturatedFatG":0.01,"fiberG":2.4,"sodiumMg":0,"cholesterolMg":0,"potassiumMg":181,"calciumMg":40,"ironMg":0.1}'::jsonb),
(11135,'cauliflower','{"proteinG":1.92,"carbsG":4.97,"sugarsG":1.91,"caloriesKcal":25,"fatG":0.28,"saturatedFatG":0.13,"fiberG":2,"sodiumMg":30,"cholesterolMg":0,"potassiumMg":299,"calciumMg":22,"ironMg":0.42}'::jsonb),
(5100,'chicken wings','{"proteinG":9.9,"carbsG":0,"sugarsG":0,"caloriesKcal":119.88,"fatG":8.62,"saturatedFatG":2.42,"fiberG":0,"sodiumMg":39.42,"cholesterolMg":41.58,"potassiumMg":84.24,"calciumMg":6.48,"ironMg":0.51}'::jsonb),
(15261,'tilapia','{"proteinG":20.08,"carbsG":0,"sugarsG":0,"caloriesKcal":96,"fatG":1.7,"saturatedFatG":0.58,"fiberG":0,"sodiumMg":52,"cholesterolMg":50,"potassiumMg":302,"calciumMg":10,"ironMg":0.56}'::jsonb),
(9150,'lemon','{"proteinG":1.1,"carbsG":9.32,"sugarsG":2.5,"caloriesKcal":29,"fatG":0.3,"saturatedFatG":0.04,"fiberG":2.8,"sodiumMg":2,"cholesterolMg":0,"potassiumMg":138,"calciumMg":26,"ironMg":0.6}'::jsonb),
(10011457,'spinach','{"proteinG":2.86,"carbsG":3.63,"sugarsG":0.42,"caloriesKcal":23,"fatG":0.39,"saturatedFatG":0.06,"fiberG":2.2,"sodiumMg":79,"cholesterolMg":0,"potassiumMg":558,"calciumMg":99,"ironMg":2.71}'::jsonb),
(5006,'whole chicken','{"proteinG":8.93,"carbsG":0,"sugarsG":0,"caloriesKcal":103.2,"fatG":7.23,"saturatedFatG":2.07,"fiberG":0,"sodiumMg":33.6,"cholesterolMg":36,"potassiumMg":90.72,"calciumMg":5.28,"ironMg":0.43}'::jsonb),
(9159,'lime','{"proteinG":0.7,"carbsG":10.5,"sugarsG":1.69,"caloriesKcal":30,"fatG":0.2,"saturatedFatG":0.02,"fiberG":2.8,"sodiumMg":2,"cholesterolMg":0,"potassiumMg":102,"calciumMg":33,"ironMg":0.6}'::jsonb),
(11233,'kale','{"proteinG":2.92,"carbsG":4.42,"sugarsG":0.8,"caloriesKcal":35,"fatG":1.49,"saturatedFatG":0.18,"fiberG":4.1,"sodiumMg":53,"cholesterolMg":0,"potassiumMg":348,"calciumMg":254,"ironMg":1.6}'::jsonb),
(9112,'grapefruit','{"proteinG":0.77,"carbsG":10.7,"sugarsG":6.89,"caloriesKcal":42,"fatG":0.14,"saturatedFatG":0.02,"fiberG":1.6,"sodiumMg":0,"cholesterolMg":0,"potassiumMg":135,"calciumMg":22,"ironMg":0.08}'::jsonb),
(11252,'lettuce','{"proteinG":0.9,"carbsG":2.97,"sugarsG":1.97,"caloriesKcal":14,"fatG":0.14,"saturatedFatG":0.02,"fiberG":1.2,"sodiumMg":10,"cholesterolMg":0,"potassiumMg":141,"calciumMg":18,"ironMg":0.41}'::jsonb),
(5662,'ground turkey','{"proteinG":23.57,"carbsG":0,"sugarsG":0,"caloriesKcal":112,"fatG":1.95,"saturatedFatG":0.49,"fiberG":0,"sodiumMg":51,"cholesterolMg":55,"potassiumMg":295,"calciumMg":3,"ironMg":0.77}'::jsonb),
(10015121,'tuna','{"proteinG":19,"carbsG":0.08,"sugarsG":0,"caloriesKcal":90,"fatG":0.94,"saturatedFatG":0.22,"fiberG":0,"sodiumMg":219,"cholesterolMg":36,"potassiumMg":176,"calciumMg":18,"ironMg":1.67}'::jsonb),
(9252,'pear','{"proteinG":0.36,"carbsG":15.2,"sugarsG":9.75,"caloriesKcal":57,"fatG":0.14,"saturatedFatG":0.02,"fiberG":3.1,"sodiumMg":1,"cholesterolMg":0,"potassiumMg":116,"calciumMg":9,"ironMg":0.18}'::jsonb),
(5332,'ground chicken','{"proteinG":17.44,"carbsG":0.04,"sugarsG":0,"caloriesKcal":143,"fatG":8.1,"saturatedFatG":2.3,"fiberG":0,"sodiumMg":60,"cholesterolMg":86,"potassiumMg":522,"calciumMg":6,"ironMg":0.82}'::jsonb),
(15270,'shrimp','{"proteinG":20.1,"carbsG":0,"sugarsG":null,"caloriesKcal":85,"fatG":0.51,"saturatedFatG":0.1,"fiberG":null,"sodiumMg":119,"cholesterolMg":161,"potassiumMg":264,"calciumMg":64,"ironMg":0.52}'::jsonb),
(9236,'peach','{"proteinG":0.91,"carbsG":10.1,"sugarsG":8.39,"caloriesKcal":42,"fatG":0.27,"saturatedFatG":0.02,"fiberG":1.5,"sodiumMg":13,"cholesterolMg":0,"potassiumMg":122,"calciumMg":4,"ironMg":0.34}'::jsonb),
(11109,'cabbage','{"proteinG":1.28,"carbsG":5.8,"sugarsG":3.2,"caloriesKcal":25,"fatG":0.1,"saturatedFatG":0.03,"fiberG":2.5,"sodiumMg":18,"cholesterolMg":0,"potassiumMg":170,"calciumMg":40,"ironMg":0.47}'::jsonb),
(10015172,'scallops','{"proteinG":12.06,"carbsG":3.18,"sugarsG":0,"caloriesKcal":69,"fatG":0.49,"saturatedFatG":0.13,"fiberG":0,"sodiumMg":392,"cholesterolMg":24,"potassiumMg":205,"calciumMg":6,"ironMg":0.38}'::jsonb),
(9191,'nectarine','{"proteinG":1.06,"carbsG":9.18,"sugarsG":7.89,"caloriesKcal":39,"fatG":0.28,"saturatedFatG":0,"fiberG":1.5,"sodiumMg":13,"cholesterolMg":0,"potassiumMg":131,"calciumMg":2,"ironMg":0.3}'::jsonb),
(11112,'red cabbage','{"proteinG":1.43,"carbsG":7.37,"sugarsG":3.83,"caloriesKcal":31,"fatG":0.16,"saturatedFatG":0.02,"fiberG":2.1,"sodiumMg":27,"cholesterolMg":0,"potassiumMg":243,"calciumMg":45,"ironMg":0.8}'::jsonb),
(15164,'mussels','{"proteinG":6.07,"carbsG":1.88,"sugarsG":0,"caloriesKcal":43.86,"fatG":1.14,"saturatedFatG":0.22,"fiberG":0,"sodiumMg":145.86,"cholesterolMg":14.28,"potassiumMg":163.2,"calciumMg":13.26,"ironMg":2.01}'::jsonb),
(11098,'brussels sprouts','{"proteinG":3.38,"carbsG":8.95,"sugarsG":2.2,"caloriesKcal":43,"fatG":0.3,"saturatedFatG":0.06,"fiberG":3.8,"sodiumMg":25,"cholesterolMg":0,"potassiumMg":389,"calciumMg":42,"ironMg":1.4}'::jsonb)
) v(ingredient_id,name,nutrients)
where p.id='ingredient-'||v.ingredient_id and p.spoonacular_id=v.ingredient_id
 and lower(p.name)=lower(v.name) and p.barcode is null
 and (p.nutrition_source is null or p.nutrition_source='unavailable');
commit;
select count(*) filter(where barcode is null) original_products,
 count(*) filter(where barcode is null and nutrients is not null and nutrients<>'{}'::jsonb) with_nutrition,
 count(*) filter(where barcode is not null) brand_products
from public.products;
